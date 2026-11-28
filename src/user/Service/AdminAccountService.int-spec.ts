import { BadRequestException, ConflictException, NotFoundException } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { createTestSchema, TestSchema } from '../../../test/helpers/pgTestSchema';
import { RoleEntity } from '../Database/Entity/RoleEntity';
import { SocialNetworkDiscordEntity } from '../../discord-auth/Database/Entity/SocialNetworkDiscordEntity';
import { SocialNetworkLocalEntity } from '../Database/Entity/SocialNetworkLocalEntity';
import { UserEntity } from '../Database/Entity/UserEntity';
import { RoleRepository } from '../Database/Repository/RoleRepository';
import { SocialNetworkLocalRepository } from '../Database/Repository/SocialNetworkLocalRepository';
import { UserRepository } from '../Database/Repository/UserRepository';
import { RolesEnum } from '../Enum/RolesEnum';
import { AdminAccountService } from './AdminAccountService';
import { EncrDecrService } from './EncrDecrService';

/**
 * Les opérations d'administration des comptes sur un vrai Postgres : le premier administrateur, la promotion d'un
 * compte Discord sans mot de passe, et les protections (jamais le dernier administrateur).
 */
describe('AdminAccountService (Postgres réel)', () => {
  let db: TestSchema;
  let dataSource: DataSource;
  let service: AdminAccountService;
  let encr: EncrDecrService;
  let counter = 0;

  beforeAll(async () => {
    db = await createTestSchema();
    dataSource = db.dataSource;
    encr = new EncrDecrService();

    for (const label of [RolesEnum.MEMBER, RolesEnum.VIP, RolesEnum.ADMIN, RolesEnum.GUEST]) {
      await dataSource.manager.save(RoleEntity, { label });
    }

    service = new AdminAccountService(
      new UserRepository(dataSource.getRepository(UserEntity)),
      new RoleRepository(dataSource.getRepository(RoleEntity)),
      new SocialNetworkLocalRepository(dataSource.getRepository(SocialNetworkLocalEntity)),
      encr,
    );
  }, 120_000);

  afterEach(async () => {
    // Un test d'un autre fichier ne doit jamais voir nos comptes, et nos tests ne se voient pas entre eux.
    await dataSource.query(`TRUNCATE "${db.schema}"."social_network", "${db.schema}"."user" CASCADE`);
  });

  afterAll(async () => {
    await db?.drop();
  });

  /** Un compte déjà connecté avec Discord : un utilisateur MEMBER et une ligne `discord`, sans mot de passe */
  async function discordUser(discordId = `d${++counter}`) {
    const member = await dataSource.manager.findOneByOrFail(RoleEntity, { label: RolesEnum.MEMBER });
    const user = await dataSource.manager.save(UserEntity, {
      displayName: `joueur${discordId}`,
      discriminator: '0001',
      username: `joueur${discordId}#0001`,
      slug: `joueur-${discordId}`,
      roles: [member],
    });

    await dataSource.manager.save(SocialNetworkDiscordEntity, {
      providerId: discordId,
      userId: user.id,
    });

    return { user, discordId };
  }

  describe('create', () => {
    it('crée un administrateur qui peut se connecter avec son mot de passe, sans rien envoyer', async () => {
      const account = await service.create('marie', 'un-bon-mot-de-passe', 'marie@example.com');

      expect(account).toMatchObject({
        username: 'marie',
        email: 'marie@example.com',
        emailVerified: false,
        roles: [RolesEnum.ADMIN],
        providers: ['local'],
      });

      const local = await dataSource.manager.findOneByOrFail(SocialNetworkLocalEntity, { providerId: 'marie' });

      expect(local.password).not.toBe('un-bon-mot-de-passe');
      expect(await encr.useBcryptCompare('un-bon-mot-de-passe', local.password!)).toBe(true);
    });

    it('refuse un nom déjà pris (sans tenir compte de la casse), un mot de passe trop court ou trop long', async () => {
      await service.create('marie', 'un-bon-mot-de-passe');

      await expect(service.create('MARIE', 'un-bon-mot-de-passe')).rejects.toThrow(ConflictException);
      await expect(service.create('paul', 'court')).rejects.toThrow(BadRequestException);
      await expect(service.create('paul', 'x'.repeat(73))).rejects.toThrow(BadRequestException);
      await expect(service.create('  ', 'un-bon-mot-de-passe')).rejects.toThrow(BadRequestException);
    });
  });

  describe('promote', () => {
    it('promeut un compte Discord par son identifiant, sans mot de passe, et garde ses autres rôles', async () => {
      const { discordId, user } = await discordUser();
      const vip = await dataSource.manager.findOneByOrFail(RoleEntity, { label: RolesEnum.VIP });
      await dataSource.manager.save(UserEntity, { ...user, roles: [...user.roles, vip] });

      const account = await service.promote(`discord:${discordId}`);

      expect(account.roles.sort()).toEqual([RolesEnum.ADMIN, RolesEnum.MEMBER, RolesEnum.VIP]);
      expect(account.providers).toEqual(['discord']);
    });

    it('promeut aussi par nom de connexion ou par e-mail, et rejouer ne change rien', async () => {
      await service.create('marie', 'un-bon-mot-de-passe', 'marie@example.com');
      const { user } = await discordUser();
      await dataSource.manager.save(UserEntity, { ...user, email: 'joueur@example.com' });

      expect((await service.promote('joueur@example.com')).roles).toContain(RolesEnum.ADMIN);
      const again = await service.promote('joueur@example.com');

      expect(again.roles.filter((role) => role === 'ADMIN')).toHaveLength(1);
      expect((await service.promote('MARIE')).roles).toEqual([RolesEnum.ADMIN]);
    });

    it('refuse un compte inconnu et une adresse portée par deux comptes', async () => {
      await expect(service.promote('discord:inconnu')).rejects.toThrow(NotFoundException);
      await expect(service.promote('personne')).rejects.toThrow(NotFoundException);

      const a = await discordUser();
      const b = await discordUser();
      await dataSource.manager.save(UserEntity, { ...a.user, email: 'double@example.com' });
      await dataSource.manager.save(UserEntity, { ...b.user, email: 'double@example.com' });

      await expect(service.promote('double@example.com')).rejects.toThrow(ConflictException);
    });
  });

  describe('demote et dernier administrateur', () => {
    it('retire ADMIN et laisse MEMBER quand il ne reste aucun rôle', async () => {
      await service.create('marie', 'un-bon-mot-de-passe');
      await service.create('paul', 'un-bon-mot-de-passe');

      const account = await service.demote('paul');

      expect(account.roles).toEqual([RolesEnum.MEMBER]);
      expect((await service.listAdmins()).map((a) => a.username)).toEqual(['marie']);
    });

    it('refuse de retirer ou de laisser retirer le dernier administrateur', async () => {
      await service.create('marie', 'un-bon-mot-de-passe');

      await expect(service.demote('marie')).rejects.toThrow(new ConflictException('LAST_ADMIN'));

      const marie = await service.find('marie');

      await expect(service.ensureNotLastAdmin(marie.id!)).rejects.toThrow(ConflictException);
    });

    it('laisse passer s’il reste un autre administrateur ou si le compte n’est pas administrateur', async () => {
      await service.create('marie', 'un-bon-mot-de-passe');
      const { user } = await discordUser();

      await expect(service.ensureNotLastAdmin(user.id!)).resolves.toBeUndefined();

      await service.promote(`discord:${await discordIdOf(user)}`);
      const marie = await service.find('marie');

      await expect(service.ensureNotLastAdmin(marie.id!)).resolves.toBeUndefined();
    });
  });

  describe('setPassword', () => {
    it('change le mot de passe d’un compte à mot de passe', async () => {
      await service.create('marie', 'un-bon-mot-de-passe');

      await service.setPassword('marie', 'un-autre-mot-de-passe');

      const local = await dataSource.manager.findOneByOrFail(SocialNetworkLocalEntity, { providerId: 'marie' });

      expect(await encr.useBcryptCompare('un-autre-mot-de-passe', local.password!)).toBe(true);
      expect(await encr.useBcryptCompare('un-bon-mot-de-passe', local.password!)).toBe(false);
    });

    it('donne une connexion par mot de passe à un compte qui n’avait que Discord', async () => {
      const { discordId, user } = await discordUser();

      const account = await service.setPassword(`discord:${discordId}`, 'un-bon-mot-de-passe');

      expect(account.providers.sort()).toEqual(['discord', 'local']);

      const local = await dataSource.manager.findOneByOrFail(SocialNetworkLocalEntity, { userId: user.id });

      expect(local.providerId).toBe(user.displayName);
      expect(await encr.useBcryptCompare('un-bon-mot-de-passe', local.password!)).toBe(true);
    });

    it('refuse un mot de passe trop court', async () => {
      await service.create('marie', 'un-bon-mot-de-passe');

      await expect(service.setPassword('marie', 'court')).rejects.toThrow(BadRequestException);
    });
  });

  it('listAdmins : seulement les administrateurs, par nom', async () => {
    await service.create('zoe', 'un-bon-mot-de-passe');
    await service.create('alice', 'un-bon-mot-de-passe');
    await discordUser();

    expect((await service.listAdmins()).map((a) => a.username)).toEqual(['alice', 'zoe']);
  });

  /** Sert à retrouver l'identifiant Discord d'un utilisateur de test. */
  async function discordIdOf(user: UserEntity): Promise<string> {
    const row = await dataSource.manager.findOneByOrFail(SocialNetworkDiscordEntity, { userId: user.id });

    return row.providerId!;
  }
});

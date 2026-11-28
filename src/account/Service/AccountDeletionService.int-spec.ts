import { BadRequestException, ConflictException, NotFoundException } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { createTestSchema, TestSchema } from '../../../test/helpers/pgTestSchema';
import { RefreshTokenEntity } from '../../user/Database/Entity/RefreshTokenEntity';
import { RoleEntity } from '../../user/Database/Entity/RoleEntity';
import { RoleRepository } from '../../user/Database/Repository/RoleRepository';
import { SocialNetworkLocalRepository } from '../../user/Database/Repository/SocialNetworkLocalRepository';
import { UserRepository } from '../../user/Database/Repository/UserRepository';
import { RefreshTokenRepository } from '../../user/Database/Repository/RefreshTokenRepository';
import { SocialNetworkLocalEntity } from '../../user/Database/Entity/SocialNetworkLocalEntity';
import { UserEntity } from '../../user/Database/Entity/UserEntity';
import { RolesEnum } from '../../user/Enum/RolesEnum';
import { AdminAccountService } from '../../user/Service/AdminAccountService';
import { PasswordCheckService } from '../../user/Service/PasswordCheckService';
import { RateLimiterService } from '../../user/Service/RateLimiterService';
import { SessionRevocationService } from '../../user/Service/SessionRevocationService';
import { AccountErasureStep } from '../Interface/AccountErasureStep';
import { AccountDeletionService } from './AccountDeletionService';
import { AccountErasureRegistryService } from './AccountErasureRegistryService';

/** Un faux chiffrement : le mot de passe « bon » est celui qui vaut « hash:<mot de passe> ». */
const fakeEncr = {
  useBcryptCompare: (value: string, hash: string) => Promise.resolve(hash === `hash:${value}`),
};

/**
 * La suppression de compte sur un vrai Postgres : tout ce qui touche l'utilisateur disparaît, rien de ce qui touche
 * les autres, et rien n'est supprimé tant qu'une étape extérieure (abonnement...) n'a pas pu s'exécuter.
 */
describe('AccountDeletionService (Postgres réel)', () => {
  let db: TestSchema;
  let dataSource: DataSource;
  let registry: AccountErasureRegistryService;
  let service: AccountDeletionService;
  let sessions: SessionRevocationService;
  let revoked: string[];
  let counter = 0;

  beforeAll(async () => {
    db = await createTestSchema();
    dataSource = db.dataSource;

    for (const label of [RolesEnum.MEMBER, RolesEnum.GUEST, RolesEnum.ADMIN]) {
      await dataSource.manager.save(RoleEntity, { label });
    }
  }, 120_000);

  beforeEach(() => {
    registry = new AccountErasureRegistryService();
    const localRepository = new SocialNetworkLocalRepository(dataSource.getRepository(SocialNetworkLocalEntity));

    sessions = new SessionRevocationService(new RefreshTokenRepository(dataSource.getRepository(RefreshTokenEntity)));
    revoked = [];
    sessions.onRevoked((userId) => revoked.push(userId));
    service = new AccountDeletionService(
      dataSource,
      registry,
      new PasswordCheckService(localRepository, fakeEncr as never, new RateLimiterService()),
      new AdminAccountService(
        new UserRepository(dataSource.getRepository(UserEntity)),
        new RoleRepository(dataSource.getRepository(RoleEntity)),
        localRepository,
        fakeEncr as never,
      ),
      sessions,
    );
  });

  afterAll(async () => {
    await db?.drop();
  });

  async function newUser(role: RolesEnum = RolesEnum.MEMBER) {
    const n = ++counter;

    return dataSource.manager.save(UserEntity, {
      displayName: `utilisateur ${n}`,
      discriminator: String(n).padStart(4, '0'),
      username: `utilisateur${n}#0000`,
      slug: `utilisateur-${n}`,
      email: `utilisateur${n}@example.com`,
      emailVerified: true,
      roles: [await dataSource.manager.findOneByOrFail(RoleEntity, { label: role })],
    });
  }

  const addLocal = (user: UserEntity, password?: string) =>
    dataSource.manager.save(SocialNetworkLocalEntity, {
      providerId: `local-${user.id}`,
      username: `local-${user.id}`,
      password,
      email: user.email,
      userId: user.id,
    });

  const exists = (user: UserEntity) => dataSource.manager.exists(UserEntity, { where: { id: user.id } });

  const count = async (table: string, column: string, id: string) =>
    Number(
      (
        await dataSource.query<{ n: string }[]>(
          `SELECT count(*)::text AS n FROM "${db.schema}"."${table}" WHERE "${column}" = $1`,
          [id],
        )
      )[0].n,
    );

  /** Remplit une table sans cascade (sessions) et une table avec (comptes liés). */
  async function fillWithData(user: UserEntity) {
    await dataSource.manager.save(RefreshTokenEntity, {
      token: `hash-${user.id}`,
      userId: user.id,
      expiresAt: new Date(Date.now() + 3_600_000),
      revoked: false,
    });
    await addLocal(user);
  }

  describe('ce qui part avec l’utilisateur', () => {
    it('efface le compte et toutes ses données, sans toucher à celles des autres', async () => {
      const me = await newUser();
      const other = await newUser();
      await fillWithData(me);
      await fillWithData(other);

      await service.delete(me.id!);

      expect(await exists(me)).toBe(false);
      expect(await count('refresh_token', 'userId', me.id!)).toBe(0);
      expect(await count('social_network', 'userId', me.id!)).toBe(0);

      expect(await exists(other)).toBe(true);
      expect(await count('refresh_token', 'userId', other.id!)).toBe(1);
      expect(await count('social_network', 'userId', other.id!)).toBe(1);
    });

    it('est tout ou rien : si la suppression de l’utilisateur échoue, rien n’est perdu', async () => {
      const me = await newUser();
      await fillWithData(me);
      // Un déclencheur (dans le schéma de test seulement) fait échouer la dernière étape : la suppression du compte.
      await dataSource.query(
        `CREATE FUNCTION "${db.schema}".refuse_delete() RETURNS trigger AS $$
         BEGIN RAISE EXCEPTION 'refus de test'; END; $$ LANGUAGE plpgsql`,
      );
      await dataSource.query(
        `CREATE TRIGGER refuse BEFORE DELETE ON "${db.schema}"."user"
         FOR EACH ROW EXECUTE FUNCTION "${db.schema}".refuse_delete()`,
      );

      try {
        await expect(service.delete(me.id!)).rejects.toThrow('refus de test');
      } finally {
        await dataSource.query(`DROP TRIGGER refuse ON "${db.schema}"."user"`);
      }

      expect(await exists(me)).toBe(true);
      expect(await count('refresh_token', 'userId', me.id!)).toBe(1);
      expect(await count('social_network', 'userId', me.id!)).toBe(1);
    });

    it('n’oublie aucune table rattachée à un utilisateur : sans cascade, il faut la vider à la main', async () => {
      const columns = await dataSource.query<{ table_name: string; column_name: string }[]>(
        `SELECT table_name, column_name FROM information_schema.columns
          WHERE table_schema = $1 AND column_name IN ('userId', 'authorId')`,
        [db.schema],
      );
      const cascading = await dataSource.query<{ child: string; col: string }[]>(
        `SELECT c.conrelid::regclass::text AS child, a.attname AS col
           FROM pg_constraint c JOIN pg_attribute a ON a.attrelid = c.conrelid AND a.attnum = ANY (c.conkey)
          WHERE c.contype = 'f' AND c.connamespace = $1::regnamespace
            AND c.confrelid = format('%I.%I', $1::text, 'user')::regclass AND c.confdeltype = 'c'`,
        [db.schema],
      );
      const cascades = new Set(cascading.map((row) => `${row.child.replace(`${db.schema}.`, '')}.${row.col}`));

      const notCascading = columns
        .map((row) => `${row.table_name}.${row.column_name}`)
        .filter((key) => !cascades.has(key))
        .sort();

      // Ces tables sont vidées à la main par `AccountDeletionService` ou une étape du carnet. Une nouvelle
      // table dans cette liste oblige à décider : ajouter la cascade (`onDelete: 'CASCADE'`), ou la vider explicitement
      // (puis l'ajouter ici).
      expect(notCascading).toEqual(['refresh_token.userId']);
    });
  });

  describe('qui peut supprimer', () => {
    it('refuse un administrateur, sans rien supprimer', async () => {
      const admin = await newUser(RolesEnum.ADMIN);

      await expect(service.delete(admin.id!)).rejects.toMatchObject({ message: 'ADMIN_ACCOUNT_PROTECTED' });
      await expect(service.delete(admin.id!)).rejects.toBeInstanceOf(ConflictException);
      expect(await exists(admin)).toBe(true);
    });

    it('répond « introuvable » pour un compte qui n’existe pas', async () => {
      await expect(service.delete('00000000-0000-4000-8000-000000000000')).rejects.toBeInstanceOf(NotFoundException);
    });

    it('supprime un compte invité sans rien demander', async () => {
      const guest = await newUser(RolesEnum.GUEST);

      await service.delete(guest.id!);

      expect(await exists(guest)).toBe(false);
    });
  });

  describe('mot de passe', () => {
    it('est exigé quand le compte en a un : sans lui, rien n’est supprimé', async () => {
      const me = await newUser();
      await addLocal(me, 'hash:secret');

      await expect(service.delete(me.id!)).rejects.toMatchObject({ message: 'PASSWORD_REQUIRED' });
      await expect(service.delete(me.id!)).rejects.toBeInstanceOf(BadRequestException);
      expect(await exists(me)).toBe(true);
    });

    it('doit être le bon : un mauvais mot de passe ne supprime rien', async () => {
      const me = await newUser();
      await addLocal(me, 'hash:secret');

      await expect(service.delete(me.id!, 'autre')).rejects.toMatchObject({ message: 'PASSWORD_INVALID' });
      expect(await exists(me)).toBe(true);
    });

    it('supprime le compte quand il est bon', async () => {
      const me = await newUser();
      await addLocal(me, 'hash:secret');

      await service.delete(me.id!, 'secret');

      expect(await exists(me)).toBe(false);
    });

    it('n’est pas exigé d’un compte dont le mot de passe a été coupé (repris par un titulaire certifié)', async () => {
      const me = await newUser();
      await addLocal(me, undefined);

      await service.delete(me.id!);

      expect(await exists(me)).toBe(false);
    });
  });

  describe('suppression par un administrateur', () => {
    it('efface le compte d’un autre avec ses données, sans son mot de passe, et prévient les abonnés', async () => {
      const admin = await newUser(RolesEnum.ADMIN);
      const other = await newUser(RolesEnum.ADMIN);
      const target = await newUser();

      await addLocal(target, 'hash:secret');
      await dataSource.manager.save(RefreshTokenEntity, {
        userId: target.id,
        token: 'empreinte',
        expiresAt: new Date(Date.now() + 60_000),
      });

      await service.deleteByAdmin(admin.id!, target.id!);

      expect(await exists(target)).toBe(false);
      expect(await count('refresh_token', 'userId', target.id!)).toBe(0);
      expect(await exists(admin)).toBe(true);
      expect(await exists(other)).toBe(true);
      expect(revoked).toEqual([target.id]);
    });

    it('passe par les étapes d’effacement des domaines, comme le titulaire', async () => {
      const admin = await newUser(RolesEnum.ADMIN);
      const target = await newUser();
      const calls: string[] = [];
      const step: AccountErasureStep = {
        name: 'test',
        beforeErase: () => {
          calls.push('before');
          return Promise.resolve();
        },
        erase: () => {
          calls.push('erase');
          return Promise.resolve();
        },
      };

      registry.register(step);
      await service.deleteByAdmin(admin.id!, target.id!);

      expect(calls).toEqual(['before', 'erase']);
    });

    it('refuse de supprimer son propre compte (CANNOT_DELETE_SELF)', async () => {
      const admin = await newUser(RolesEnum.ADMIN);

      await expect(service.deleteByAdmin(admin.id!, admin.id!)).rejects.toMatchObject({
        response: { message: 'CANNOT_DELETE_SELF' },
      });
      expect(await exists(admin)).toBe(true);
    });

    it('refuse de supprimer le dernier administrateur (LAST_ADMIN)', async () => {
      await dataSource.query(`DELETE FROM "${db.schema}"."user" WHERE id IN (
        SELECT ur."userId" FROM "${db.schema}"."user_roles_role" ur
        JOIN "${db.schema}"."role" r ON r.id = ur."roleId" WHERE r.label = 'ADMIN')`);

      const lastAdmin = await newUser(RolesEnum.ADMIN);
      const caller = await newUser();

      await expect(service.deleteByAdmin(caller.id!, lastAdmin.id!)).rejects.toMatchObject({
        response: { message: 'LAST_ADMIN' },
      });
      expect(await exists(lastAdmin)).toBe(true);
    });

    it('répond « introuvable » pour un compte qui n’existe pas', async () => {
      const admin = await newUser(RolesEnum.ADMIN);

      await expect(service.deleteByAdmin(admin.id!, '00000000-0000-4000-8000-000000000000')).rejects.toBeInstanceOf(
        NotFoundException,
      );
    });
  });

  describe('étapes inscrites par les domaines', () => {
    it('lancent `beforeErase` avant tout, puis `erase` dans la transaction', async () => {
      const me = await newUser();
      const events: string[] = [];
      const step: AccountErasureStep = {
        name: 'fichiers',
        beforeErase: (userId) => {
          events.push(`avant:${userId}`);

          return Promise.resolve();
        },
        erase: async (manager, userId) => {
          events.push(`pendant:${userId}`);
          await manager.query(`SELECT 1`);
        },
      };
      registry.register(step);

      await service.delete(me.id!);

      expect(events).toEqual([`avant:${me.id}`, `pendant:${me.id}`]);
      expect(await exists(me)).toBe(false);
    });

    it('ne suppriment rien quand `beforeErase` échoue (prestataire en panne : l’abonnement continuerait)', async () => {
      const me = await newUser();
      await fillWithData(me);
      registry.register({ name: 'abonnement', beforeErase: () => Promise.reject(new Error('prestataire en panne')) });

      await expect(service.delete(me.id!)).rejects.toThrow('prestataire en panne');

      expect(await exists(me)).toBe(true);
      expect(await count('refresh_token', 'userId', me.id!)).toBe(1);
      expect(await count('social_network', 'userId', me.id!)).toBe(1);
    });

    it('sont annulées avec la transaction quand une étape `erase` échoue', async () => {
      const me = await newUser();
      await fillWithData(me);
      registry.register({
        name: 'vide-les-comptes-lies',
        erase: async (manager) => {
          await manager.delete(SocialNetworkLocalEntity, { userId: me.id });
        },
      });
      registry.register({ name: 'casse', erase: () => Promise.reject(new Error('étape cassée')) });

      await expect(service.delete(me.id!)).rejects.toThrow('étape cassée');

      expect(await exists(me)).toBe(true);
      expect(await count('social_network', 'userId', me.id!)).toBe(1);
    });

    it('refusent une étape inscrite deux fois', () => {
      registry.register({ name: 'doublon' });

      expect(() => registry.register({ name: 'doublon' })).toThrow('déjà inscrite');
    });
  });
});

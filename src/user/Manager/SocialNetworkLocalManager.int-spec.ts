import { createTestSchema, TestSchema, withSchemaRunner } from '../../../test/helpers/pgTestSchema';
import { RoleEntity } from '../Database/Entity/RoleEntity';
import { SocialNetworkLocalEntity } from '../Database/Entity/SocialNetworkLocalEntity';
import { UserEntity } from '../Database/Entity/UserEntity';
import { RoleRepository } from '../Database/Repository/RoleRepository';
import { SocialNetworkLocalRepository } from '../Database/Repository/SocialNetworkLocalRepository';
import { UserRepository } from '../Database/Repository/UserRepository';
import { EncrDecrService } from '../Service/EncrDecrService';
import { MailService } from '../Service/MailService';
import { SocialNetworkLocalManager } from './SocialNetworkLocalManager';
import { RefreshTokenEntity } from '../Database/Entity/RefreshTokenEntity';
import { RefreshTokenRepository } from '../Database/Repository/RefreshTokenRepository';
import { SessionRevocationService } from '../Service/SessionRevocationService';

const OLD_PASSWORD = 'ancien-mot-de-passe';
const NEW_PASSWORD = 'nouveau-mot-de-passe';
const IN_AN_HOUR = () => new Date(Date.now() + 3_600_000);

/**
 * Réinitialisation du mot de passe, sur un vrai Postgres.
 *
 * Le piège : `findOneBy({ passwordResetToken: undefined })` n'ajoute AUCUNE condition (TypeORM ignore `undefined`) et
 * renvoie le premier compte de la table (ordre non garanti, en pratique souvent le plus ancien, donc l'administrateur).
 * Un appel sans jeton changeait donc le mot de passe de ce compte, s'il avait une demande de réinitialisation en cours,
 * sans connaître son jeton.
 */
describe('SocialNetworkLocalManager.resetPassword (Postgres réel)', () => {
  let db: TestSchema;
  let manager: SocialNetworkLocalManager;
  let encr: EncrDecrService;

  beforeAll(async () => {
    db = await createTestSchema();
    encr = new EncrDecrService();
    manager = new SocialNetworkLocalManager(
      new SocialNetworkLocalRepository(db.dataSource.getRepository(SocialNetworkLocalEntity)),
      new RoleRepository(db.dataSource.getRepository(RoleEntity)),
      new UserRepository(db.dataSource.getRepository(UserEntity)),
      encr,
      {} as MailService,
      new SessionRevocationService(new RefreshTokenRepository(db.dataSource.getRepository(RefreshTokenEntity))),
    );
  }, 120_000);

  afterAll(async () => {
    await db?.drop();
  });

  beforeEach(async () => {
    await withSchemaRunner(db.schema, (runner) =>
      runner.query('TRUNCATE TABLE "user", "social_network", "refresh_token" CASCADE'),
    );
  });

  /** Un compte local, avec ou sans demande de réinitialisation en cours. */
  async function newAccount(n: number, reset?: { token: string; expiresAt: Date }) {
    const user = await db.dataSource.manager.save(UserEntity, {
      displayName: `joueur${n}`,
      discriminator: String(n).padStart(4, '0'),
      username: `joueur${n}#0000`,
      slug: `joueur-${n}`,
      email: `joueur${n}@example.test`,
      passwordResetToken: reset?.token ?? null,
      passwordResetTokenExpiresAt: reset?.expiresAt ?? null,
    });
    await db.dataSource.manager.save(SocialNetworkLocalEntity, {
      provider: 'local',
      providerId: `joueur${n}`,
      username: `joueur${n}`,
      password: await encr.useBcryptHash(OLD_PASSWORD),
      userId: user.id,
    });

    return user;
  }

  const passwordIs = async (userId: string | undefined, password: string) => {
    const account = await db.dataSource.manager.findOneByOrFail(SocialNetworkLocalEntity, { userId });

    return encr.useBcryptCompare(password, account.password!);
  };

  it('ferme les sessions ouvertes du joueur, et seulement les siennes', async () => {
    const user = await newAccount(1, { token: 'jeton-valide', expiresAt: IN_AN_HOUR() });
    const other = await newAccount(2);
    const session = (userId?: string) =>
      db.dataSource.manager.save(RefreshTokenEntity, { userId, token: 'empreinte', expiresAt: IN_AN_HOUR() });
    const mine = await session(user.id);
    const theirs = await session(other.id);

    expect(await manager.resetPassword('jeton-valide', NEW_PASSWORD)).toBe(true);

    const revoked = async (id?: string) =>
      (await db.dataSource.manager.findOneByOrFail(RefreshTokenEntity, { id })).revoked;
    expect(await revoked(mine.id)).toBe(true);
    expect(await revoked(theirs.id)).toBe(false);
  });

  it('change le mot de passe avec le bon jeton, tant qu’il est valide, et le consomme', async () => {
    const user = await newAccount(1, { token: 'jeton-valide', expiresAt: IN_AN_HOUR() });

    expect(await manager.resetPassword('jeton-valide', NEW_PASSWORD)).toBe(true);

    expect(await passwordIs(user.id, NEW_PASSWORD)).toBe(true);
    const stored = await db.dataSource.manager.findOneByOrFail(UserEntity, { id: user.id });
    expect(stored.passwordResetToken).toBeNull();
    expect(await manager.resetPassword('jeton-valide', 'autre-mot-de-passe')).toBe(false);
  });

  it('refuse un jeton inconnu et ne touche à aucun compte', async () => {
    const user = await newAccount(1, { token: 'jeton-valide', expiresAt: IN_AN_HOUR() });

    expect(await manager.resetPassword('jeton-inconnu', NEW_PASSWORD)).toBe(false);

    expect(await passwordIs(user.id, OLD_PASSWORD)).toBe(true);
  });

  it('refuse un jeton expiré', async () => {
    const user = await newAccount(1, { token: 'jeton-perime', expiresAt: new Date(Date.now() - 1_000) });

    expect(await manager.resetPassword('jeton-perime', NEW_PASSWORD)).toBe(false);

    expect(await passwordIs(user.id, OLD_PASSWORD)).toBe(true);
  });

  it.each([
    ['absent (undefined)', undefined],
    ['null', null],
    ['vide', ''],
  ])(
    'sans jeton (%s) : ne change le mot de passe d’aucun compte, même avec une demande en cours',
    async (_label, token) => {
      // Un seul compte, qui vient de demander une réinitialisation : une requête sans condition ne peut renvoyer que
      // lui (avec plusieurs comptes, l'ordre des lignes sans ORDER BY rendrait le test aléatoire).
      const victim = await newAccount(1, { token: 'jeton-de-la-victime', expiresAt: IN_AN_HOUR() });

      const reset = await manager.resetPassword(token as unknown as string, NEW_PASSWORD);

      expect(reset).toBe(false);
      expect(await passwordIs(victim.id, OLD_PASSWORD)).toBe(true);
      const stored = await db.dataSource.manager.findOneByOrFail(UserEntity, { id: victim.id });
      expect(stored.passwordResetToken).toBe('jeton-de-la-victime');
    },
  );

  describe('confirmEmail', () => {
    it('confirme l’e-mail du compte qui porte le jeton', async () => {
      const user = await newAccount(1);
      await db.dataSource.manager.update(UserEntity, { id: user.id }, { emailVerificationToken: 'jeton-courrier' });

      expect(await manager.confirmEmail('jeton-courrier')).toBe(true);

      const stored = await db.dataSource.manager.findOneByOrFail(UserEntity, { id: user.id });
      expect(stored).toMatchObject({ emailVerified: true, emailVerificationToken: null });
    });

    it.each([
      ['absent (undefined)', undefined],
      ['vide', ''],
    ])('sans jeton (%s) : ne confirme l’e-mail d’aucun compte', async (_label, token) => {
      const first = await newAccount(1);
      await db.dataSource.manager.update(UserEntity, { id: first.id }, { emailVerificationToken: 'jeton-du-premier' });

      expect(await manager.confirmEmail(token as unknown as string)).toBe(false);

      const stored = await db.dataSource.manager.findOneByOrFail(UserEntity, { id: first.id });
      expect(stored).toMatchObject({ emailVerified: false, emailVerificationToken: 'jeton-du-premier' });
    });
  });
});

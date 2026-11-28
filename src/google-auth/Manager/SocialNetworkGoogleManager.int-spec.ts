import { BadRequestException, ConflictException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { DataSource } from 'typeorm';
import { createTestSchema, TestSchema } from '../../../test/helpers/pgTestSchema';
import { ItemNotFoundException } from '../../app/Api/Exception/ItemNotFoundException';
import { RefreshTokenEntity } from '../../user/Database/Entity/RefreshTokenEntity';
import { RoleEntity } from '../../user/Database/Entity/RoleEntity';
import { SocialNetworkEntity } from '../../user/Database/Entity/SocialNetworkEntity';
import { SocialNetworkLocalEntity } from '../../user/Database/Entity/SocialNetworkLocalEntity';
import { UserEntity } from '../../user/Database/Entity/UserEntity';
import { RefreshTokenRepository } from '../../user/Database/Repository/RefreshTokenRepository';
import { SessionRevocationService } from '../../user/Service/SessionRevocationService';
import { RoleRepository } from '../../user/Database/Repository/RoleRepository';
import { SocialNetworkLocalRepository } from '../../user/Database/Repository/SocialNetworkLocalRepository';
import { SocialNetworkRepository } from '../../user/Database/Repository/SocialNetworkRepository';
import { UserRepository } from '../../user/Database/Repository/UserRepository';
import { RolesEnum } from '../../user/Enum/RolesEnum';
import { SocialAccountService } from '../../user/Service/SocialAccountService';
import { SocialProviderRegistryService } from '../../user/Service/SocialProviderRegistryService';
import { SocialNetworkGoogleEntity } from '../Database/Entity/SocialNetworkGoogleEntity';
import { SocialNetworkGoogleRepository } from '../Database/Repository/SocialNetworkGoogleRepository';
import { SocialNetworkGoogleInterface } from '../Interface/SocialNetworkGoogleInterface';
import { GoogleApiService } from '../Service/GoogleApiService';
import { SocialNetworkGoogleManager } from './SocialNetworkGoogleManager';

/** Ce que Google « répond » au prochain `connect` : le test le fixe, sans appeler Google. */
let googleProfile: SocialNetworkGoogleInterface;

const fakeGoogleApi = {
  connect: () => Promise.resolve({ accessToken: 'ya29.secret-token', accessTokenType: 'Bearer' }),
  me: () => Promise.resolve({ ...googleProfile }),
} as unknown as GoogleApiService;

/** Les identifiants du fournisseur sont tous renseignés, sauf quand un test les retire. */
let configured = true;
const config = {
  get: (key: string) => (configured ? `valeur-de-${key}` : undefined),
  getOrThrow: (key: string) => `valeur-de-${key}`,
} as unknown as ConfigService;

/**
 * La connexion et la liaison avec Google sur un vrai Postgres : rapprochement des comptes par adresse e-mail certifiée,
 * protection contre la prise de contrôle d'un compte non confirmé, lien et dé-lien depuis le profil, données gardées.
 */
describe('SocialNetworkGoogleManager (Postgres réel)', () => {
  let db: TestSchema;
  let dataSource: DataSource;
  let manager: SocialNetworkGoogleManager;
  let accounts: SocialAccountService;
  let registry: SocialProviderRegistryService;
  let userRepository: UserRepository;
  let counter = 0;

  beforeAll(async () => {
    db = await createTestSchema();
    dataSource = db.dataSource;

    userRepository = new UserRepository(dataSource.getRepository(UserEntity));
    const roleRepository = new RoleRepository(dataSource.getRepository(RoleEntity));
    accounts = new SocialAccountService(
      userRepository,
      new SocialNetworkRepository(dataSource.getRepository(SocialNetworkEntity)),
      new SocialNetworkLocalRepository(dataSource.getRepository(SocialNetworkLocalEntity)),
      new SessionRevocationService(new RefreshTokenRepository(dataSource.getRepository(RefreshTokenEntity))),
      roleRepository,
    );
    registry = new SocialProviderRegistryService();
    manager = new SocialNetworkGoogleManager(
      config,
      fakeGoogleApi,
      new SocialNetworkGoogleRepository(dataSource.getRepository(SocialNetworkGoogleEntity)),
      roleRepository,
      userRepository,
      accounts,
      registry,
    );

    for (const label of [RolesEnum.MEMBER, RolesEnum.GUEST, RolesEnum.ADMIN]) {
      await dataSource.manager.save(RoleEntity, { label });
    }
  }, 120_000);

  afterAll(async () => {
    await db?.drop();
  });

  const nextGoogle = (overrides: Partial<SocialNetworkGoogleInterface> = {}) => {
    counter += 1;
    googleProfile = {
      providerId: `google-sub-${counter}`,
      email: `google${counter}@example.com`,
      emailVerified: true,
      username: 'Marie Google',
      avatar: 'https://photo.example/marie.jpg',
      ...overrides,
    };

    return googleProfile;
  };

  const role = (label: RolesEnum) => dataSource.manager.findOneByOrFail(RoleEntity, { label });

  async function newUser(options: { email?: string; emailVerified?: boolean; roles?: RolesEnum[] } = {}) {
    const n = ++counter;
    const roles = await Promise.all((options.roles ?? [RolesEnum.MEMBER]).map(role));

    return dataSource.manager.save(UserEntity, {
      displayName: `joueur ${n}`,
      discriminator: String(n).padStart(4, '0'),
      username: `joueur${n}#0000`,
      slug: `joueur-${n}`,
      email: options.email,
      emailVerified: options.emailVerified ?? false,
      emailVerificationToken: options.emailVerified ? null : 'token-de-confirmation',
      passwordResetToken: 'token-de-reinitialisation',
      passwordResetTokenExpiresAt: new Date(Date.now() + 3_600_000),
      roles,
    });
  }

  const addLocal = (user: UserEntity, password = '$2b$10$mot-de-passe-hache') =>
    dataSource.manager.save(SocialNetworkLocalEntity, {
      providerId: `local-${user.id}`,
      username: `local-${user.id}`,
      password,
      email: user.email,
      userId: user.id,
    });

  const addGuest = (user: UserEntity) =>
    dataSource.query(
      `INSERT INTO "${db.schema}"."social_network" ("provider", "providerId", "userId") VALUES ('guest', 'guest', $1)`,
      [user.id],
    );

  const addRefreshToken = (userId: string) =>
    dataSource.manager.save(RefreshTokenEntity, {
      token: `hash-${userId}`,
      userId,
      expiresAt: new Date(Date.now() + 3_600_000),
      revoked: false,
    });

  const reload = (id: string) => dataSource.manager.findOneOrFail(UserEntity, { where: { id } });
  const networksOf = (userId: string) =>
    dataSource.manager.find(SocialNetworkEntity, { where: { userId }, order: { provider: 'ASC' } });
  const providersOf = async (userId: string) => (await networksOf(userId)).map((network) => network.provider);
  const localPasswordOf = async (userId: string) =>
    (
      await dataSource.query<{ password: string | null }[]>(
        `SELECT "password" FROM "${db.schema}"."social_network" WHERE provider = 'local' AND "userId" = $1`,
        [userId],
      )
    )[0]?.password;

  describe('carnet des fournisseurs', () => {
    it('s’inscrit au démarrage : les routes génériques le trouvent par son nom', () => {
      manager.onModuleInit();

      expect(registry.get('google')).toBe(manager);
      expect(registry.providers()).toContain('google');
    });

    it('répond « introuvable » pour un fournisseur inconnu', () => {
      expect(() => registry.get('myspace')).toThrow(ItemNotFoundException);
      expect(() => registry.get('')).toThrow(ItemNotFoundException);
    });

    it('sait si ses identifiants sont renseignés sur ce serveur', () => {
      expect(manager.isConfigured()).toBe(true);

      configured = false;
      try {
        expect(manager.isConfigured()).toBe(false);
      } finally {
        configured = true;
      }
    });

    it('refuse de se connecter ou de lier quand il n’est pas paramétré, avec un code clair', async () => {
      const me = await newUser({ email: 'moi@example.com', emailVerified: true });
      nextGoogle();
      configured = false;

      try {
        await expect(manager.connect('code')).rejects.toMatchObject({ message: 'SOCIAL_PROVIDER_NOT_CONFIGURED' });
        await expect(manager.link(me.id!, 'code')).rejects.toMatchObject({ message: 'SOCIAL_PROVIDER_NOT_CONFIGURED' });
      } finally {
        configured = true;
      }
    });
  });

  describe('connexion (connect)', () => {
    it('crée un compte pour un nouveau venu, avec son adresse certifiée, confirmée d’office', async () => {
      const google = nextGoogle();

      const { user, linkedExisting } = await manager.connect('code');

      expect(linkedExisting).toBe(false);
      const stored = await reload(user.id!);
      expect(stored).toMatchObject({ email: google.email, emailVerified: true });
      expect(await providersOf(user.id!)).toEqual(['google']);
    });

    it('ne garde pas l’adresse quand Google ne la certifie pas, et ne confirme rien', async () => {
      nextGoogle({ emailVerified: false });

      const { user } = await manager.connect('code');

      const stored = await reload(user.id!);
      expect(stored.email ?? null).toBeNull();
      expect(stored.emailVerified).toBe(false);
    });

    it('ne garde pas d’adresse quand Google n’en donne pas', async () => {
      nextGoogle({ email: undefined });

      const { user } = await manager.connect('code');

      expect((await reload(user.id!)).email ?? null).toBeNull();
    });

    it('ne garde du compte Google que son identifiant : ni jeton, ni adresse, ni nom, ni photo', async () => {
      const google = nextGoogle();

      const { user } = await manager.connect('code');

      const rows = await dataSource.query<Record<string, unknown>[]>(
        `SELECT "providerId", "username", "email", "avatar", "accessToken"
           FROM "${db.schema}"."social_network" WHERE "userId" = $1`,
        [user.id],
      );
      expect(rows).toEqual([
        { providerId: google.providerId, username: null, email: null, avatar: null, accessToken: null },
      ]);
    });

    it('reconnecte le compte déjà lié, sans en créer un autre ni dire qu’il vient d’être lié', async () => {
      nextGoogle();
      const first = await manager.connect('code');

      const second = await manager.connect('code');

      expect(second.user.id).toBe(first.user.id);
      expect(second.linkedExisting).toBe(false);
      expect(await dataSource.manager.countBy(UserEntity, {})).toBeGreaterThan(0);
    });

    it('lie le compte existant dont l’adresse est confirmée, sans toucher à son mot de passe ni sessions', async () => {
      const google = nextGoogle();
      const existing = await newUser({ email: google.email, emailVerified: true });
      await addLocal(existing);
      await addRefreshToken(existing.id!);

      const { user, linkedExisting } = await manager.connect('code');

      expect(user.id).toBe(existing.id);
      expect(linkedExisting).toBe(true);
      expect(await providersOf(existing.id!)).toEqual(['google', 'local']);
      expect(await localPasswordOf(existing.id!)).toBe('$2b$10$mot-de-passe-hache');
      expect((await dataSource.manager.findOneByOrFail(RefreshTokenEntity, { userId: existing.id })).revoked).toBe(
        false,
      );
      expect((await reload(existing.id!)).passwordResetToken).toBe('token-de-reinitialisation');
    });

    it('ne crée pas de second compte pour une adresse déjà connue', async () => {
      const google = nextGoogle();
      const existing = await newUser({ email: google.email, emailVerified: true });
      const before = await dataSource.manager.countBy(UserEntity, {});

      await manager.connect('code');

      expect(await dataSource.manager.countBy(UserEntity, {})).toBe(before);
      expect(await providersOf(existing.id!)).toContain('google');
    });

    it('compare l’adresse sans tenir compte de la casse ni des espaces', async () => {
      const google = nextGoogle({ email: 'Marie.Dupont@Example.COM' });
      const existing = await newUser({ email: '  marie.dupont@example.com ', emailVerified: true });

      const { user } = await manager.connect('code');

      expect(google.email).toBe('Marie.Dupont@Example.COM');
      expect(user.id).toBe(existing.id);
    });

    it('lie un compte dont l’adresse n’a jamais été confirmée, et le reprend à celui qui l’avait créé', async () => {
      const google = nextGoogle();
      const squatter = await newUser({ email: google.email, emailVerified: false });
      await addLocal(squatter);
      const bystander = await newUser({ email: 'ailleurs@example.com', emailVerified: true });
      await addLocal(bystander);
      await addRefreshToken(squatter.id!);

      const { user, linkedExisting } = await manager.connect('code');

      expect(user.id).toBe(squatter.id);
      expect(linkedExisting).toBe(true);
      const stored = await reload(squatter.id!);
      expect(stored).toMatchObject({
        emailVerified: true,
        emailVerificationToken: null,
        passwordResetToken: null,
        passwordResetTokenExpiresAt: null,
      });
      expect(await localPasswordOf(squatter.id!)).toBeNull();
      expect(await localPasswordOf(bystander.id!)).toBe('$2b$10$mot-de-passe-hache');
      expect((await dataSource.manager.findOneByOrFail(RefreshTokenEntity, { userId: squatter.id })).revoked).toBe(
        true,
      );
      expect(await providersOf(squatter.id!)).toEqual(['google', 'local']);
    });

    it('ne rapproche jamais un compte quand Google ne certifie pas l’adresse', async () => {
      const google = nextGoogle({ emailVerified: false });
      const existing = await newUser({ email: google.email, emailVerified: true });
      await addLocal(existing);

      const { user, linkedExisting } = await manager.connect('code');

      expect(user.id).not.toBe(existing.id);
      expect(linkedExisting).toBe(false);
      expect(await providersOf(existing.id!)).toEqual(['local']);
    });

    it('refuse de choisir quand plusieurs comptes portent l’adresse, sans rien lier', async () => {
      const google = nextGoogle();
      const first = await newUser({ email: google.email, emailVerified: true });
      const second = await newUser({ email: google.email, emailVerified: false });

      await expect(manager.connect('code')).rejects.toMatchObject({ message: 'SOCIAL_LINK_AMBIGUOUS' });

      expect(await providersOf(first.id!)).toEqual([]);
      expect(await providersOf(second.id!)).toEqual([]);
    });

    it('ignore un compte qui a déjà un autre compte Google lié et crée un nouveau compte', async () => {
      const google = nextGoogle();
      const existing = await newUser({ email: google.email, emailVerified: true });
      await dataSource.manager.save(SocialNetworkGoogleEntity, { providerId: 'autre-google', userId: existing.id });

      const { user, linkedExisting } = await manager.connect('code');

      expect(user.id).not.toBe(existing.id);
      expect(linkedExisting).toBe(false);
      expect(await providersOf(existing.id!)).toEqual(['google']);
    });

    it('ne touche pas à un compte sans adresse (un invité) même si Google en donne une', async () => {
      const guest = await newUser({ roles: [RolesEnum.GUEST] });
      nextGoogle();

      const { user } = await manager.connect('code');

      expect(user.id).not.toBe(guest.id);
    });
  });

  describe('lien depuis le profil (link)', () => {
    it('ajoute Google au compte du joueur connecté', async () => {
      const me = await newUser({ email: 'moi@example.com', emailVerified: true });
      await addLocal(me);
      nextGoogle();

      await manager.link(me.id!, 'code');

      expect(await providersOf(me.id!)).toEqual(['google', 'local']);
    });

    it('ne garde du compte Google que son identifiant', async () => {
      const me = await newUser({ email: 'moi@example.com', emailVerified: true });
      await addLocal(me);
      const google = nextGoogle();

      await manager.link(me.id!, 'code');

      const rows = await dataSource.query<Record<string, unknown>[]>(
        `SELECT "providerId", "username", "email", "avatar", "accessToken"
           FROM "${db.schema}"."social_network" WHERE "userId" = $1 AND provider = 'google'`,
        [me.id],
      );
      expect(rows).toEqual([
        { providerId: google.providerId, username: null, email: null, avatar: null, accessToken: null },
      ]);
    });

    it('refuse un compte Google déjà lié à quelqu’un d’autre, sans rien changer', async () => {
      nextGoogle();
      const owner = (await manager.connect('code')).user;
      const me = await newUser({ email: 'moi@example.com', emailVerified: true });
      await addLocal(me);

      await expect(manager.link(me.id!, 'code')).rejects.toMatchObject({ message: 'SOCIAL_ACCOUNT_TAKEN' });

      expect(await providersOf(me.id!)).toEqual(['local']);
      expect(await providersOf(owner.id!)).toEqual(['google']);
    });

    it('refuse quand le joueur a déjà un compte Google lié', async () => {
      nextGoogle();
      const me = (await manager.connect('code')).user;
      nextGoogle();

      await expect(manager.link(me.id!, 'code')).rejects.toMatchObject({ message: 'PROVIDER_ALREADY_LINKED' });
    });

    it('refuse de relier une seconde fois le même compte Google, sans doublon', async () => {
      nextGoogle();
      const me = (await manager.connect('code')).user;

      await expect(manager.link(me.id!, 'code')).rejects.toBeInstanceOf(ConflictException);
      expect(await providersOf(me.id!)).toEqual(['google']);
    });

    it('confirme l’adresse du compte quand Google certifie la même', async () => {
      const me = await newUser({ email: 'moi@example.com', emailVerified: false });
      await addLocal(me);
      nextGoogle({ email: 'MOI@example.com' });

      await manager.link(me.id!, 'code');

      expect(await reload(me.id!)).toMatchObject({ emailVerified: true, emailVerificationToken: null });
    });

    it('ne confirme rien quand Google ne certifie pas l’adresse, ou en donne une autre', async () => {
      const me = await newUser({ email: 'moi@example.com', emailVerified: false });
      await addLocal(me);
      nextGoogle({ email: 'moi@example.com', emailVerified: false });
      await manager.link(me.id!, 'code');
      expect((await reload(me.id!)).emailVerified).toBe(false);

      const other = await newUser({ email: 'autre@example.com', emailVerified: false });
      await addLocal(other);
      nextGoogle({ email: 'pas-la-meme@example.com' });
      await manager.link(other.id!, 'code');
      expect((await reload(other.id!)).emailVerified).toBe(false);
    });

    it('n’importe pas l’adresse de Google dans un compte membre qui n’en avait pas', async () => {
      const me = await newUser({ email: undefined });
      await addLocal(me);
      nextGoogle();

      await manager.link(me.id!, 'code');

      expect((await reload(me.id!)).email ?? null).toBeNull();
    });

    it('fait d’un invité un membre (même compte, même progression) et reprend l’adresse certifiée libre', async () => {
      const guest = await newUser({ roles: [RolesEnum.GUEST] });
      await addGuest(guest);
      const google = nextGoogle();

      const upgraded = await manager.link(guest.id!, 'code');

      expect(upgraded.id).toBe(guest.id);
      const stored = await reload(guest.id!);
      expect(stored.roles?.map((r) => r.label)).toEqual([RolesEnum.MEMBER]);
      expect(stored).toMatchObject({ email: google.email, emailVerified: true });
      expect(await providersOf(guest.id!)).toEqual(['google', 'guest']);
    });

    it('ne donne pas à un invité une adresse déjà portée par un autre compte', async () => {
      const google = nextGoogle();
      await newUser({ email: google.email, emailVerified: true });
      const guest = await newUser({ roles: [RolesEnum.GUEST] });
      await addGuest(guest);

      await manager.link(guest.id!, 'code');

      const stored = await reload(guest.id!);
      expect(stored.email ?? null).toBeNull();
      expect(stored.roles?.map((r) => r.label)).toEqual([RolesEnum.MEMBER]);
    });

    it('ne remplace pas l’adresse d’un compte qui en a déjà une, même invité', async () => {
      const guest = await newUser({ email: 'deja@example.com', emailVerified: false, roles: [RolesEnum.GUEST] });
      await addGuest(guest);
      nextGoogle();

      await manager.link(guest.id!, 'code');

      expect((await reload(guest.id!)).email).toBe('deja@example.com');
    });

    it('refuse un fournisseur qu’on ne peut pas lier', async () => {
      const me = await newUser({ email: 'moi@example.com', emailVerified: true });

      for (const provider of ['local', 'guest', 'myspace', '']) {
        await expect(accounts.assertLinkable(me.id!, provider, 'x')).rejects.toBeInstanceOf(BadRequestException);
      }
    });

    it('ne donne pas à un invité une adresse que Google ne certifie pas', async () => {
      const guest = await newUser({ roles: [RolesEnum.GUEST] });
      await addGuest(guest);
      nextGoogle({ emailVerified: false });

      await manager.link(guest.id!, 'code');

      expect((await reload(guest.id!)).email ?? null).toBeNull();
    });

    it('laisse intacts les rôles d’un administrateur', async () => {
      const admin = await newUser({ email: 'admin@example.com', emailVerified: true, roles: [RolesEnum.ADMIN] });
      await addLocal(admin);
      nextGoogle();

      await manager.link(admin.id!, 'code');

      expect((await reload(admin.id!)).roles?.map((r) => r.label)).toEqual([RolesEnum.ADMIN]);
    });
  });

  describe('recherche par adresse', () => {
    it('ne trouve personne pour une adresse vide, même si des comptes ont une adresse vide', async () => {
      await newUser({ email: '', emailVerified: false });

      expect(await userRepository.findAllByEmail('')).toEqual([]);
      expect(await userRepository.findAllByEmail('   ')).toEqual([]);
      expect(await accounts.candidatesForEmail('google', '  ')).toEqual([]);
    });
  });

  describe('dé-lien (unlink)', () => {
    it('retire Google quand une autre façon de se connecter reste', async () => {
      const me = await newUser({ email: 'moi@example.com', emailVerified: true });
      await addLocal(me);
      nextGoogle();
      await manager.link(me.id!, 'code');

      await accounts.unlink(me.id!, 'google');

      expect(await providersOf(me.id!)).toEqual(['local']);
    });

    it('efface l’identifiant Google : plus rien du compte Google n’est gardé', async () => {
      const me = await newUser({ email: 'moi@example.com', emailVerified: true });
      await addLocal(me);
      const google = nextGoogle();
      await manager.link(me.id!, 'code');

      await accounts.unlink(me.id!, 'google');

      const rows = await dataSource.query<unknown[]>(
        `SELECT * FROM "${db.schema}"."social_network" WHERE "providerId" = $1`,
        [google.providerId],
      );
      expect(rows).toEqual([]);
    });

    it('permet de relier ensuite le même compte Google', async () => {
      const me = await newUser({ email: 'moi@example.com', emailVerified: true });
      await addLocal(me);
      nextGoogle();
      await manager.link(me.id!, 'code');
      await accounts.unlink(me.id!, 'google');

      await manager.link(me.id!, 'code');

      expect(await providersOf(me.id!)).toEqual(['google', 'local']);
    });

    it('refuse de retirer la dernière façon de se connecter', async () => {
      nextGoogle();
      const me = (await manager.connect('code')).user;

      await expect(accounts.unlink(me.id!, 'google')).rejects.toMatchObject({ message: 'LAST_LOGIN_METHOD' });

      expect(await providersOf(me.id!)).toEqual(['google']);
    });

    it('ne compte pas le compte invité comme une façon de se reconnecter', async () => {
      const guest = await newUser({ roles: [RolesEnum.GUEST] });
      await addGuest(guest);
      nextGoogle();
      await manager.link(guest.id!, 'code');

      await expect(accounts.unlink(guest.id!, 'google')).rejects.toMatchObject({ message: 'LAST_LOGIN_METHOD' });
    });

    it('répond « introuvable » quand ce compte n’est pas lié', async () => {
      const me = await newUser({ email: 'moi@example.com', emailVerified: true });
      await addLocal(me);

      await expect(accounts.unlink(me.id!, 'google')).rejects.toBeInstanceOf(ItemNotFoundException);
    });

    it.each(['local', 'guest', 'myspace', ''])(
      'refuse de délier « %s » : ce n’est pas un compte qu’on délie',
      async (provider) => {
        const me = await newUser({ email: 'moi@example.com', emailVerified: true });
        await addLocal(me);

        await expect(accounts.unlink(me.id!, provider)).rejects.toBeInstanceOf(BadRequestException);
        expect(await providersOf(me.id!)).toEqual(['local']);
      },
    );

    it('ne délie que le compte du joueur demandé', async () => {
      const mine = await newUser({ email: 'moi@example.com', emailVerified: true });
      await addLocal(mine);
      nextGoogle();
      await manager.link(mine.id!, 'code');
      const other = await newUser({ email: 'autre@example.com', emailVerified: true });
      await addLocal(other);
      nextGoogle();
      await manager.link(other.id!, 'code');

      await accounts.unlink(mine.id!, 'google');

      expect(await providersOf(other.id!)).toEqual(['google', 'local']);
    });
  });
});

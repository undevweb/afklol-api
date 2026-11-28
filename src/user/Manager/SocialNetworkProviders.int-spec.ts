import { ConfigService } from '@nestjs/config';
import { DataSource } from 'typeorm';
import { createTestSchema, TestSchema } from '../../../test/helpers/pgTestSchema';
import { RoleEntity } from '../../user/Database/Entity/RoleEntity';
import { SocialNetworkEntity } from '../../user/Database/Entity/SocialNetworkEntity';
import { SocialNetworkLocalEntity } from '../../user/Database/Entity/SocialNetworkLocalEntity';
import { RefreshTokenEntity } from '../../user/Database/Entity/RefreshTokenEntity';
import { UserEntity } from '../../user/Database/Entity/UserEntity';
import { RefreshTokenRepository } from '../../user/Database/Repository/RefreshTokenRepository';
import { SessionRevocationService } from '../../user/Service/SessionRevocationService';
import { RoleRepository } from '../../user/Database/Repository/RoleRepository';
import { SocialNetworkLocalRepository } from '../../user/Database/Repository/SocialNetworkLocalRepository';
import { SocialNetworkRepository } from '../../user/Database/Repository/SocialNetworkRepository';
import { UserRepository } from '../../user/Database/Repository/UserRepository';
import { RolesEnum } from '../../user/Enum/RolesEnum';
import { SocialAccountService } from '../../user/Service/SocialAccountService';
import type { SocialProviderHandler } from '../../user/Service/SocialProviderRegistryService';
import { SocialProviderRegistryService } from '../../user/Service/SocialProviderRegistryService';
import { SocialNetworkDiscordEntity } from '../../discord-auth/Database/Entity/SocialNetworkDiscordEntity';
import { SocialNetworkFacebookEntity } from '../../facebook-auth/Database/Entity/SocialNetworkFacebookEntity';
import { SocialNetworkTwitterEntity } from '../../twitter-auth/Database/Entity/SocialNetworkTwitterEntity';
import { SocialNetworkDiscordRepository } from '../../discord-auth/Database/Repository/SocialNetworkDiscordRepository';
// eslint-disable-next-line max-len
import { SocialNetworkFacebookRepository } from '../../facebook-auth/Database/Repository/SocialNetworkFacebookRepository';
import { SocialNetworkTwitterRepository } from '../../twitter-auth/Database/Repository/SocialNetworkTwitterRepository';
import { SocialNetworkInterface } from '../../user/Interface/SocialNetworkInterface';
import { SocialNetworkDiscordManager } from '../../discord-auth/Manager/SocialNetworkDiscordManager';
import { SocialNetworkFacebookManager } from '../../facebook-auth/Manager/SocialNetworkFacebookManager';
import { SocialNetworkTwitterManager } from '../../twitter-auth/Manager/SocialNetworkTwitterManager';

/** Ce que les tests demandent à un gestionnaire, quel que soit son fournisseur. */
type TestedManager = SocialProviderHandler & {
  onModuleInit(): void;
  getSocialEnv(): { clientId: string; clientSecret: string; redirectUri: string };
};

/** Ce que le fournisseur « répond » au prochain échange de code : le test le fixe, sans appeler personne. */
let profile: SocialNetworkInterface & { username?: string };
/** Les preuves PKCE reçues par le fournisseur lors du dernier échange. */
let lastVerifier: string | undefined;

const fakeApi = {
  connect: (_id: string, _secret: string, _uri: string, _code: string, verifier?: string) => {
    lastVerifier = verifier;

    return Promise.resolve({ accessToken: 'secret-token', accessTokenType: 'Bearer' });
  },
  me: () => Promise.resolve({ ...profile }),
};

const config = {
  get: (key: string) => `valeur-de-${key}`,
  getOrThrow: (key: string) => `valeur-de-${key}`,
} as unknown as ConfigService;

/**
 * Discord, Facebook et X sur un vrai Postgres. Le cœur des règles (rapprochement, protections) est testé avec Google :
 * ici on vérifie ce qui change d'un fournisseur à l'autre, à savoir quelle adresse est certifiée, et que chacun
 * s'inscrit au carnet, garde son propre type de ligne et ne conserve que l'identifiant du compte.
 */
describe('Discord, Facebook et X (Postgres réel)', () => {
  let db: TestSchema;
  let dataSource: DataSource;
  let registry: SocialProviderRegistryService;
  let managers: Record<'discord' | 'facebook' | 'twitter', TestedManager>;
  let counter = 0;

  beforeAll(async () => {
    db = await createTestSchema();
    dataSource = db.dataSource;

    const userRepository = new UserRepository(dataSource.getRepository(UserEntity));
    const roleRepository = new RoleRepository(dataSource.getRepository(RoleEntity));
    const accounts = new SocialAccountService(
      userRepository,
      new SocialNetworkRepository(dataSource.getRepository(SocialNetworkEntity)),
      new SocialNetworkLocalRepository(dataSource.getRepository(SocialNetworkLocalEntity)),
      new SessionRevocationService(new RefreshTokenRepository(dataSource.getRepository(RefreshTokenEntity))),
      roleRepository,
    );
    registry = new SocialProviderRegistryService();

    managers = {
      discord: new SocialNetworkDiscordManager(
        config,
        fakeApi,
        new SocialNetworkDiscordRepository(dataSource.getRepository(SocialNetworkDiscordEntity)),
        roleRepository,
        userRepository,
        accounts,
        registry,
      ),
      facebook: new SocialNetworkFacebookManager(
        config,
        fakeApi,
        new SocialNetworkFacebookRepository(dataSource.getRepository(SocialNetworkFacebookEntity)),
        roleRepository,
        userRepository,
        accounts,
        registry,
      ),
      twitter: new SocialNetworkTwitterManager(
        config,
        fakeApi,
        new SocialNetworkTwitterRepository(dataSource.getRepository(SocialNetworkTwitterEntity)),
        roleRepository,
        userRepository,
        accounts,
        registry,
      ),
    };

    for (const label of [RolesEnum.MEMBER, RolesEnum.GUEST, RolesEnum.ADMIN]) {
      await dataSource.manager.save(RoleEntity, { label });
    }
  }, 120_000);

  afterAll(async () => {
    await db?.drop();
  });

  const nextProfile = (overrides: Partial<typeof profile> = {}) => {
    counter += 1;
    profile = {
      providerId: `compte-${counter}`,
      email: `joueur${counter}@example.com`,
      emailVerified: false,
      username: 'Marie',
      ...overrides,
    };

    return profile;
  };

  async function existingUser(email: string, emailVerified: boolean) {
    const n = ++counter;

    return dataSource.manager.save(UserEntity, {
      displayName: `joueur ${n}`,
      discriminator: String(n).padStart(4, '0'),
      username: `joueur${n}#0000`,
      slug: `joueur-${n}`,
      email,
      emailVerified,
      roles: [await dataSource.manager.findOneByOrFail(RoleEntity, { label: RolesEnum.MEMBER })],
    });
  }

  const providersOf = async (userId: string) =>
    (await dataSource.manager.find(SocialNetworkEntity, { where: { userId }, order: { provider: 'ASC' } })).map(
      (network) => network.provider,
    );

  describe('carnet des fournisseurs', () => {
    it('chacun s’inscrit sous son nom, et seulement le sien', () => {
      for (const manager of Object.values(managers)) {
        manager.onModuleInit();
      }

      expect(registry.providers().sort()).toEqual(['discord', 'facebook', 'twitter']);
      expect(registry.get('discord')).toBe(managers.discord);
      expect(registry.get('facebook')).toBe(managers.facebook);
      expect(registry.get('twitter')).toBe(managers.twitter);
    });

    it.each(['discord', 'facebook', 'twitter'] as const)('%s lit ses identifiants sous son propre préfixe', (name) => {
      expect(managers[name].getSocialEnv()).toEqual({
        clientId: `valeur-de-${name.toUpperCase()}_CLIENT_ID`,
        clientSecret: `valeur-de-${name.toUpperCase()}_CLIENT_SECRET`,
        redirectUri: `valeur-de-${name.toUpperCase()}_REDIRECT_URI`,
      });
    });
  });

  describe.each(['discord', 'facebook', 'twitter'] as const)('%s : ce qui est gardé', (name) => {
    it('crée un compte et ne garde que l’identifiant, sous le bon type de ligne', async () => {
      nextProfile({ emailVerified: false });

      const { user, linkedExisting } = await managers[name].connect('code');

      expect(linkedExisting).toBe(false);
      expect(await providersOf(user.id!)).toEqual([name]);
      const rows = await dataSource.query<Record<string, unknown>[]>(
        `SELECT "providerId", "username", "email", "avatar", "accessToken"
           FROM "${db.schema}"."social_network" WHERE "userId" = $1`,
        [user.id],
      );
      expect(rows).toEqual([
        { providerId: profile.providerId, username: null, email: null, avatar: null, accessToken: null },
      ]);
    });

    it('reconnecte le compte déjà lié sans en créer un autre', async () => {
      nextProfile();
      const first = await managers[name].connect('code');

      const second = await managers[name].connect('code');

      expect(second.user.id).toBe(first.user.id);
      expect(second.linkedExisting).toBe(false);
    });

    it('lie depuis le profil et refuse un second compte du même fournisseur', async () => {
      const me = await existingUser(`profil-${name}@example.com`, true);
      nextProfile({ emailVerified: false });
      await managers[name].link(me.id!, 'code');
      expect(await providersOf(me.id!)).toEqual([name]);

      nextProfile({ emailVerified: false });

      await expect(managers[name].link(me.id!, 'code')).rejects.toMatchObject({ message: 'PROVIDER_ALREADY_LINKED' });
    });

    it('refuse de lier un compte du fournisseur déjà pris par un autre joueur', async () => {
      nextProfile();
      const owner = await managers[name].connect('code');
      const me = await existingUser(`autre-${name}@example.com`, true);

      await expect(managers[name].link(me.id!, 'code')).rejects.toMatchObject({ message: 'SOCIAL_ACCOUNT_TAKEN' });
      expect(await providersOf(owner.user.id!)).toEqual([name]);
      expect(await providersOf(me.id!)).toEqual([]);
    });
  });

  describe('rapprochement par adresse e-mail', () => {
    it('Discord : une adresse certifiée (« verified ») rapproche du compte existant', async () => {
      const existing = await existingUser('discord-verifie@example.com', true);
      nextProfile({ email: 'discord-verifie@example.com', emailVerified: true });

      const { user, linkedExisting } = await managers.discord.connect('code');

      expect(user.id).toBe(existing.id);
      expect(linkedExisting).toBe(true);
      expect(await providersOf(existing.id!)).toEqual(['discord']);
    });

    it('Discord : une adresse non vérifiée ne rapproche de rien et ne crée pas de doublon d’adresse', async () => {
      const existing = await existingUser('discord-non-verifie@example.com', true);
      nextProfile({ email: 'discord-non-verifie@example.com', emailVerified: false });

      const { user, linkedExisting } = await managers.discord.connect('code');

      expect(user.id).not.toBe(existing.id);
      expect(linkedExisting).toBe(false);
      expect(await providersOf(existing.id!)).toEqual([]);
      expect((await dataSource.manager.findOneByOrFail(UserEntity, { id: user.id })).email ?? null).toBeNull();
    });

    it.each(['facebook', 'twitter'] as const)(
      '%s : jamais de rapprochement par adresse, même identique à celle d’un compte confirmé',
      async (name) => {
        const existing = await existingUser(`${name}-meme@example.com`, true);
        nextProfile({ email: `${name}-meme@example.com`, emailVerified: false });

        const { user, linkedExisting } = await managers[name].connect('code');

        expect(user.id).not.toBe(existing.id);
        expect(linkedExisting).toBe(false);
        expect(await providersOf(existing.id!)).toEqual([]);
      },
    );
  });

  describe('preuve PKCE', () => {
    it('est transmise au fournisseur pour la connexion comme pour la liaison', async () => {
      nextProfile();
      await managers.twitter.connect('code', 'preuve-pkce-connexion');
      expect(lastVerifier).toBe('preuve-pkce-connexion');

      const me = await existingUser('pkce@example.com', true);
      nextProfile();
      await managers.twitter.link(me.id!, 'code', 'preuve-pkce-liaison');
      expect(lastVerifier).toBe('preuve-pkce-liaison');
    });
  });
});

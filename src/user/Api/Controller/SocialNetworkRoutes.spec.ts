import { ItemNotFoundException } from '../../../app/Api/Exception/ItemNotFoundException';
import { SocialProviderRegistryService } from '../../Service/SocialProviderRegistryService';
import { MeSocialNetworkController } from './Me/MeSocialNetworkController';
import { SocialNetworkConnectController } from './SocialNetworkConnectController';

/** Un fournisseur factice qui se souvient de ce qu'on lui a demandé. */
function fakeProvider(provider: string) {
  const calls: unknown[][] = [];
  const user = { id: `joueur-${provider}` };

  return {
    calls,
    user,
    handler: {
      provider,
      isConfigured: () => true,
      connect: (...args: unknown[]) => {
        calls.push(['connect', ...args]);

        return Promise.resolve({ user, linkedExisting: provider === 'discord' });
      },
      link: (...args: unknown[]) => {
        calls.push(['link', ...args]);

        return Promise.resolve(user);
      },
    },
  };
}

const tokenService = {
  generateTokensRes: (user: { id: string }) => Promise.resolve({ success: true, for: user.id }),
};

describe('routes génériques des fournisseurs de connexion', () => {
  const res = {} as never;
  let registry: SocialProviderRegistryService;
  let google: ReturnType<typeof fakeProvider>;
  let discord: ReturnType<typeof fakeProvider>;

  beforeEach(() => {
    registry = new SocialProviderRegistryService();
    google = fakeProvider('google');
    discord = fakeProvider('discord');
    registry.register(google.handler);
    registry.register(discord.handler);
  });

  describe('POST /auth/:provider/connect', () => {
    const controller = () => new SocialNetworkConnectController(registry, tokenService as never);

    it('adresse la demande au fournisseur nommé par l’adresse, avec le code et la preuve PKCE', async () => {
      const result = await controller().connect(res, 'discord', { code: 'abc', codeVerifier: 'v'.repeat(43) });

      expect(discord.calls).toEqual([['connect', 'abc', 'v'.repeat(43)]]);
      expect(google.calls).toEqual([]);
      expect(result).toEqual({ success: true, for: 'joueur-discord', linkedExisting: true });
    });

    it('rend « linkedExisting: false » quand le compte n’a pas été rapproché', async () => {
      expect(await controller().connect(res, 'google', { code: 'abc' })).toMatchObject({ linkedExisting: false });
    });

    it('répond « introuvable » pour un fournisseur inconnu, sans rien déclencher', async () => {
      await expect(controller().connect(res, 'myspace', { code: 'abc' })).rejects.toBeInstanceOf(ItemNotFoundException);
      expect([...google.calls, ...discord.calls]).toEqual([]);
    });
  });

  describe('POST /me/social-networks/:provider/link', () => {
    const controller = () => new MeSocialNetworkController({} as never, {} as never, registry, tokenService as never);

    it('lie au joueur du jeton, jamais à un identifiant reçu dans la demande', async () => {
      const result = await controller().link({ user: { id: 'moi' } }, res, 'discord', {
        code: 'abc',
        codeVerifier: 'v'.repeat(43),
        userId: 'quelquun-d-autre',
      } as never);

      expect(discord.calls).toEqual([['link', 'moi', 'abc', 'v'.repeat(43)]]);
      expect(result).toEqual({ success: true, for: 'joueur-discord' });
    });

    it('répond « introuvable » pour un fournisseur inconnu', async () => {
      await expect(controller().link({ user: { id: 'moi' } }, res, 'myspace', { code: 'abc' })).rejects.toBeInstanceOf(
        ItemNotFoundException,
      );
    });
  });
});

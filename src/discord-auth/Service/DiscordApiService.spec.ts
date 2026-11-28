import { callOf, respondWith, restoreFetch } from '../../../test/helpers/fetchMock';
import { DiscordApiService } from './DiscordApiService';

afterEach(restoreFetch);

describe('DiscordApiService', () => {
  it('échange le code contre un jeton avec les identifiants de l’application', async () => {
    const fetchMock = respondWith({ body: { access_token: 'jeton', token_type: 'Bearer' } });

    const token = await new DiscordApiService().connect('id', 'secret', 'https://app/callback', 'le-code');

    expect(token).toEqual({ accessToken: 'jeton', accessTokenType: 'Bearer' });
    const { url, form } = callOf(fetchMock, 0);
    expect(url).toBe('https://discord.com/api/oauth2/token');
    expect(Object.fromEntries(form)).toEqual({
      client_id: 'id',
      client_secret: 'secret',
      grant_type: 'authorization_code',
      code: 'le-code',
      redirect_uri: 'https://app/callback',
    });
  });

  it('refuse une réponse sans jeton', async () => {
    respondWith({ body: { token_type: 'Bearer' } });

    await expect(new DiscordApiService().connect('id', 'secret', 'uri', 'code')).rejects.toThrow(
      'SOCIAL_CODE_REJECTED',
    );
  });

  it('lit le profil : identifiant, nom, photo, adresse', async () => {
    const fetchMock = respondWith({
      body: {
        id: '80351110224678912',
        username: 'marie',
        global_name: 'Marie D',
        avatar: 'abc123',
        email: 'm@example.com',
        verified: true,
      },
    });

    const me = await new DiscordApiService().me({ accessToken: 'jeton' });

    expect(me).toEqual({
      providerId: '80351110224678912',
      username: 'Marie D',
      avatar: 'https://cdn.discordapp.com/avatars/80351110224678912/abc123.png',
      email: 'm@example.com',
      emailVerified: true,
    });
    expect(callOf(fetchMock, 0).url).toBe('https://discord.com/api/users/@me');
    expect(callOf(fetchMock, 0).init.headers).toEqual({ Authorization: 'Bearer jeton' });
  });

  it('retombe sur le pseudo quand il n’y a pas de nom affiché, et sans photo quand il n’y en a pas', async () => {
    respondWith({ body: { id: '1', username: 'marie', global_name: null, avatar: null } });

    expect(await new DiscordApiService().me({ accessToken: 'jeton' })).toMatchObject({
      username: 'marie',
      avatar: undefined,
    });
  });

  it.each([
    [true, true],
    [false, false],
    [undefined, false],
    [null, false],
    ['true', false],
    [1, false],
  ])('ne certifie l’adresse que pour « verified: true » : %p donne %p', async (verified, expected) => {
    respondWith({ body: { id: '1', email: 'm@example.com', verified } });

    expect((await new DiscordApiService().me({ accessToken: 'jeton' })).emailVerified).toBe(expected);
  });

  it('rend un identifiant absent tel quel (le gestionnaire le refusera)', async () => {
    respondWith({ body: { username: 'marie' } });

    expect((await new DiscordApiService().me({ accessToken: 'jeton' })).providerId).toBeUndefined();
  });
});

import { callOf, respondWith, restoreFetch } from '../../../test/helpers/fetchMock';
import { FacebookApiService } from './FacebookApiService';

afterEach(restoreFetch);

describe('FacebookApiService', () => {
  it('échange le code contre un jeton, en POST (le secret ne passe pas dans l’adresse)', async () => {
    const fetchMock = respondWith({ body: { access_token: 'jeton', token_type: 'bearer' } });

    const token = await new FacebookApiService().connect('app-id', 'secret', 'https://app/callback', 'le-code');

    expect(token).toEqual({ accessToken: 'jeton', accessTokenType: 'bearer' });
    const { url, init, form } = callOf(fetchMock, 0);
    expect(url).toMatch(/^https:\/\/graph\.facebook\.com\/v\d+\.\d+\/oauth\/access_token$/);
    expect(init.method).toBe('POST');
    expect(Object.fromEntries(form)).toEqual({
      client_id: 'app-id',
      client_secret: 'secret',
      redirect_uri: 'https://app/callback',
      code: 'le-code',
    });
  });

  it('refuse une réponse sans jeton', async () => {
    respondWith({ body: {} });

    await expect(new FacebookApiService().connect('id', 'secret', 'uri', 'code')).rejects.toThrow(
      'SOCIAL_CODE_REJECTED',
    );
  });

  it('lit le profil et ne certifie jamais l’adresse, même quand Facebook en donne une', async () => {
    const fetchMock = respondWith({ body: { id: '10158', name: 'Marie D', email: 'm@example.com' } });

    const me = await new FacebookApiService().me({ accessToken: 'jeton' });

    expect(me).toEqual({ providerId: '10158', username: 'Marie D', email: 'm@example.com', emailVerified: false });
    expect(callOf(fetchMock, 0).url).toContain('/me?fields=id,name,email');
    expect(callOf(fetchMock, 0).init.headers).toEqual({ Authorization: 'Bearer jeton' });
  });

  it('accepte un profil sans adresse', async () => {
    respondWith({ body: { id: '10158', name: 'Marie D' } });

    expect(await new FacebookApiService().me({ accessToken: 'jeton' })).toMatchObject({
      providerId: '10158',
      email: undefined,
      emailVerified: false,
    });
  });
});

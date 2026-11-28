import { callOf, respondWith, restoreFetch } from '../../../test/helpers/fetchMock';
import { TwitterApiService } from './TwitterApiService';

afterEach(restoreFetch);

describe('TwitterApiService', () => {
  it('échange le code avec la preuve PKCE et l’authentification de l’application', async () => {
    const fetchMock = respondWith({ body: { access_token: 'jeton', token_type: 'bearer' } });

    const token = await new TwitterApiService().connect(
      'app-id',
      'secret',
      'https://app/callback',
      'le-code',
      'verifier-43-caracteres',
    );

    expect(token).toEqual({ accessToken: 'jeton', accessTokenType: 'bearer' });
    const { url, init, form } = callOf(fetchMock, 0);
    expect(url).toBe('https://api.twitter.com/2/oauth2/token');
    expect(init.headers?.Authorization).toBe(`Basic ${Buffer.from('app-id:secret').toString('base64')}`);
    expect(Object.fromEntries(form)).toEqual({
      code: 'le-code',
      grant_type: 'authorization_code',
      client_id: 'app-id',
      redirect_uri: 'https://app/callback',
      code_verifier: 'verifier-43-caracteres',
    });
  });

  it('refuse l’échange sans preuve PKCE, sans appeler X', async () => {
    const fetchMock = respondWith({ body: { access_token: 'jeton' } });

    await expect(new TwitterApiService().connect('id', 'secret', 'uri', 'code')).rejects.toThrow(
      'SOCIAL_CODE_REJECTED',
    );
    await expect(new TwitterApiService().connect('id', 'secret', 'uri', 'code', '')).rejects.toThrow(
      'SOCIAL_CODE_REJECTED',
    );

    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('refuse une réponse sans jeton', async () => {
    respondWith({ body: {} });

    await expect(new TwitterApiService().connect('id', 'secret', 'uri', 'code', 'v')).rejects.toThrow(
      'SOCIAL_CODE_REJECTED',
    );
  });

  it('lit le profil (réponse enveloppée dans « data ») et ne donne jamais d’adresse certifiée', async () => {
    const fetchMock = respondWith({
      body: {
        data: {
          id: '2244994945',
          name: 'Marie D',
          username: 'marie_d',
          profile_image_url: 'https://pbs.twimg.com/a.jpg',
        },
      },
    });

    const me = await new TwitterApiService().me({ accessToken: 'jeton' });

    expect(me).toEqual({
      providerId: '2244994945',
      username: 'marie_d',
      avatar: 'https://pbs.twimg.com/a.jpg',
      emailVerified: false,
    });
    expect(callOf(fetchMock, 0).url).toBe('https://api.twitter.com/2/users/me?user.fields=profile_image_url');
  });

  it('rend un identifiant absent quand la réponse n’a pas de « data »', async () => {
    respondWith({ body: { errors: [{ message: 'non' }] } });

    expect((await new TwitterApiService().me({ accessToken: 'jeton' })).providerId).toBeUndefined();
  });
});

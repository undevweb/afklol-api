import { GoogleApiService } from './GoogleApiService';

const TOKEN = { accessToken: 'jeton', accessTokenType: 'Bearer' };

/** Ce que Google répond à `userinfo`, sans appeler Google. */
function mockUserInfo(body: Record<string, unknown>) {
  const fetchMock = jest.fn().mockResolvedValue({ json: () => Promise.resolve(body) });
  global.fetch = fetchMock;

  return fetchMock;
}

describe('GoogleApiService.me', () => {
  const originalFetch = global.fetch;

  afterEach(() => {
    global.fetch = originalFetch;
  });

  it('interroge Google avec le jeton reçu', async () => {
    const fetchMock = mockUserInfo({ sub: '123' });

    await new GoogleApiService().me(TOKEN);

    expect(fetchMock).toHaveBeenCalledWith(
      'https://openidconnect.googleapis.com/v1/userinfo',
      expect.objectContaining({ headers: { authorization: 'Bearer jeton' } }),
    );
  });

  it('reprend l’identifiant, l’adresse, le nom et la photo', async () => {
    mockUserInfo({
      sub: '123',
      email: 'marie@example.com',
      email_verified: true,
      name: 'Marie Dupont',
      given_name: 'Marie',
      family_name: 'Dupont',
      picture: 'https://photo',
    });

    expect(await new GoogleApiService().me(TOKEN)).toMatchObject({
      providerId: '123',
      email: 'marie@example.com',
      username: 'Marie Dupont',
      name: 'Marie Dupont',
      givenName: 'Marie',
      familyName: 'Dupont',
      avatar: 'https://photo',
    });
  });

  it.each([
    [true, true],
    ['true', true],
    [false, false],
    ['false', false],
    [undefined, false],
    [null, false],
    ['', false],
    [1, false],
    ['TRUE', false],
  ])('ne certifie l’adresse que pour « vrai » : email_verified = %p donne %p', async (value, expected) => {
    mockUserInfo({ sub: '123', email: 'marie@example.com', email_verified: value });

    expect((await new GoogleApiService().me(TOKEN)).emailVerified).toBe(expected);
  });
});

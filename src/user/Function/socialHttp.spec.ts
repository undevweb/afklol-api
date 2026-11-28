import { BadGatewayException, BadRequestException } from '@nestjs/common';
import { getJson, identifier, postForm, text } from './socialHttp';

const originalFetch = global.fetch;

function respond(status: number, body: unknown, rejectJson = false) {
  const fetchMock = jest.fn().mockResolvedValue({
    ok: status >= 200 && status < 300,
    status,
    json: () => (rejectJson ? Promise.reject(new Error('pas du json')) : Promise.resolve(body)),
  });
  global.fetch = fetchMock;

  return fetchMock;
}

afterEach(() => {
  global.fetch = originalFetch;
});

describe('postForm', () => {
  it('envoie le formulaire encodé et rend le corps de la réponse', async () => {
    const fetchMock = respond(200, { access_token: 'jeton' });

    const body = await postForm(
      'https://fournisseur.test/token',
      { code: 'a b', grant_type: 'authorization_code' },
      { 'X-Test': '1' },
    );

    expect(body).toEqual({ access_token: 'jeton' });
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe('https://fournisseur.test/token');
    expect(init.method).toBe('POST');
    expect(init.body).toBe('code=a+b&grant_type=authorization_code');
    expect(init.headers).toMatchObject({ 'Content-Type': 'application/x-www-form-urlencoded', 'X-Test': '1' });
  });

  it('refuse un code rejeté par le fournisseur, sans reprendre sa réponse dans l’erreur', async () => {
    respond(400, { error: 'invalid_grant', error_description: 'secret-interne' });

    const error = await postForm('https://fournisseur.test/token', {}).catch((e: unknown) => e);

    expect(error).toBeInstanceOf(BadRequestException);
    expect((error as BadRequestException).message).toBe('SOCIAL_CODE_REJECTED');
    expect(JSON.stringify((error as BadRequestException).getResponse())).not.toContain('secret-interne');
  });

  it.each([
    ['sans corps', null],
    ['avec un texte', 'oups'],
  ])('refuse une réponse « réussie » %s', async (_name, body) => {
    respond(200, body);

    await expect(postForm('https://fournisseur.test/token', {})).rejects.toBeInstanceOf(BadRequestException);
  });

  it('refuse une réponse illisible', async () => {
    respond(200, null, true);

    await expect(postForm('https://fournisseur.test/token', {})).rejects.toBeInstanceOf(BadRequestException);
  });

  it('signale une panne du fournisseur (réseau coupé, délai dépassé) comme telle', async () => {
    global.fetch = jest.fn().mockRejectedValue(new Error('ECONNRESET'));

    const error = await postForm('https://fournisseur.test/token', {}).catch((e: unknown) => e);

    expect(error).toBeInstanceOf(BadGatewayException);
    expect((error as BadGatewayException).message).toBe('SOCIAL_PROVIDER_UNAVAILABLE');
  });
});

describe('getJson', () => {
  it('lit la ressource avec le jeton', async () => {
    const fetchMock = respond(200, { id: '1' });

    expect(await getJson('https://fournisseur.test/me', 'jeton')).toEqual({ id: '1' });

    const [, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(init.headers).toEqual({ Authorization: 'Bearer jeton' });
  });

  it.each([401, 500])('traite le statut %i comme une panne du fournisseur', async (status) => {
    respond(status, { message: 'non' });

    await expect(getJson('https://fournisseur.test/me', 'jeton')).rejects.toBeInstanceOf(BadGatewayException);
  });

  it('traite une réponse sans corps comme une panne', async () => {
    respond(200, null);

    await expect(getJson('https://fournisseur.test/me', 'jeton')).rejects.toBeInstanceOf(BadGatewayException);
  });

  it('signale un réseau coupé comme une panne', async () => {
    global.fetch = jest.fn().mockRejectedValue(new Error('timeout'));

    await expect(getJson('https://fournisseur.test/me', 'jeton')).rejects.toBeInstanceOf(BadGatewayException);
  });
});

describe('text', () => {
  it('garde un texte non vide, rien d’autre', () => {
    expect(text('abc')).toBe('abc');
    expect(text('')).toBeUndefined();
    expect(text(12)).toBeUndefined();
    expect(text(null)).toBeUndefined();
    expect(text(undefined)).toBeUndefined();
    expect(text({})).toBeUndefined();
  });
});

describe('identifier', () => {
  it('rend les identifiants en texte, qu’ils arrivent en texte ou en nombre', () => {
    expect(identifier('123')).toBe('123');
    expect(identifier(123)).toBe('123');
  });

  it('refuse le vide et ce qui n’est pas un identifiant', () => {
    expect(identifier('')).toBeUndefined();
    expect(identifier(Number.NaN)).toBeUndefined();
    expect(identifier(Number.POSITIVE_INFINITY)).toBeUndefined();
    expect(identifier(null)).toBeUndefined();
    expect(identifier(undefined)).toBeUndefined();
    expect(identifier({ id: 1 })).toBeUndefined();
  });
});

import { UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { RefreshTokenEntity } from '../Database/Entity/RefreshTokenEntity';
import { RefreshTokenRepository } from '../Database/Repository/RefreshTokenRepository';
import { hashRefreshToken, REFRESH_TOKEN_TYPE, sameRefreshTokenHash } from '../Function/refreshToken';
import { EncrDecrService } from './EncrDecrService';
import { TokenService } from './TokenService';
import { SessionRevocationService } from './SessionRevocationService';

const SECRET = 'secret-du-serveur';
const USER_ID = 'a885e59b-8ddb-48e7-978c-eaf351c49674';

/** Le stockage des jetons de rafraîchissement, en mémoire : la même logique que la table `refresh_token`. */
function memoryRepository() {
  const rows: RefreshTokenEntity[] = [];

  const repository = {
    rows,
    revokeAllToken: (userId: string) => {
      rows.filter((row) => row.userId === userId && !row.revoked).forEach((row) => (row.revoked = true));

      return Promise.resolve();
    },
    save: (row: RefreshTokenEntity) => {
      // Comme la colonne `revoked` de la table : fausse par défaut.
      if (!rows.includes(row)) rows.push({ revoked: false, ...row });

      return Promise.resolve(row);
    },
    findOneBy: (where: { userId: string; revoked: boolean }) =>
      Promise.resolve(rows.find((row) => row.userId === where.userId && row.revoked === where.revoked) ?? null),
  };

  return repository;
}

function setup() {
  const jwt = new JwtService({ secret: SECRET });
  const config = { getOrThrow: (key: string) => (key === 'ACCESS_TOKEN_EXPIRE_IN' ? '15m' : '7d') };
  const repository = memoryRepository();
  const service = new TokenService(
    jwt,
    config as unknown as ConfigService,
    repository as unknown as RefreshTokenRepository,
    new EncrDecrService(),
    new SessionRevocationService(repository as unknown as RefreshTokenRepository),
  );

  return { jwt, repository, service };
}

const user = { id: USER_ID, username: 'max#2140', displayName: 'Max', roles: [] };

/**
 * Enregistre ce jeton comme la session en cours du joueur, valide en base. Seul le contrôle visé par le test peut alors
 * le refuser : sans cela, la comparaison d'empreinte le refuserait de toute façon, et le test passerait pour une autre
 * raison que celle qu'il vérifie.
 */
function storeAsCurrent(repository: ReturnType<typeof memoryRepository>, token: string) {
  repository.rows.forEach((row) => (row.revoked = true));
  repository.rows.push({
    userId: USER_ID,
    revoked: false,
    expiresAt: new Date(Date.now() + 600_000),
    token: hashRefreshToken(token),
  });
}

describe('TokenService : jetons de rafraîchissement', () => {
  it('accepte le jeton en cours du joueur, une seule fois', async () => {
    const { service } = setup();
    const { refreshToken } = await service.generateTokens(user);

    await expect(service.consumeRefreshToken(refreshToken)).resolves.toBe(USER_ID);
    await expect(service.consumeRefreshToken(refreshToken)).rejects.toBeInstanceOf(UnauthorizedException);
  });

  it('refuse un jeton forgé sans le secret, même quand ses 72 premiers octets sont ceux du vrai', async () => {
    const { service } = setup();
    const { refreshToken } = await service.generateTokens(user);
    const forged = new JwtService({ secret: 'pas-le-bon-secret' }).sign(
      { sub: USER_ID, typ: REFRESH_TOKEN_TYPE },
      { expiresIn: 99_999_999 },
    );

    // L'attaque : bcrypt ne lit que 72 octets, et ceux-là ne contiennent que l'en-tête et le début de l'identifiant.
    expect(forged.slice(0, 72)).toBe(refreshToken.slice(0, 72));
    expect(await bcrypt.compare(forged, await bcrypt.hash(refreshToken, 4))).toBe(true);

    await expect(service.consumeRefreshToken(forged)).rejects.toThrow('REFRESH_TOKEN_INVALID');
  });

  it('vérifie la signature : un jeton mal signé est refusé même si son empreinte est en base', async () => {
    const { service, repository } = setup();
    const forged = new JwtService({ secret: 'pas-le-bon-secret' }).sign(
      { sub: USER_ID, typ: REFRESH_TOKEN_TYPE },
      { expiresIn: 600 },
    );
    storeAsCurrent(repository, forged);

    await expect(service.consumeRefreshToken(forged)).rejects.toThrow('REFRESH_TOKEN_INVALID');
  });

  it('ne réémet jamais le même jeton, même deux fois dans la même seconde', async () => {
    const { service } = setup();
    const first = await service.generateTokens(user);
    const second = await service.generateTokens(user);

    expect(second.refreshToken).not.toBe(first.refreshToken);
    await expect(service.consumeRefreshToken(first.refreshToken)).rejects.toThrow('REFRESH_TOKEN_INVALID');
    await expect(service.consumeRefreshToken(second.refreshToken)).resolves.toBe(USER_ID);
  });

  it('refuse un ancien jeton du joueur, déjà remplacé, bien qu’il soit encore bien signé', async () => {
    const { service } = setup();
    const { refreshToken: old } = await service.generateTokens(user);
    // Une seconde plus tard (sinon les deux jetons sont identiques, au même `iat`).
    jest.useFakeTimers({ now: Date.now() + 1_000 });
    try {
      await service.generateTokens(user);
    } finally {
      jest.useRealTimers();
    }

    await expect(service.consumeRefreshToken(old)).rejects.toThrow('REFRESH_TOKEN_INVALID');
  });

  it('refuse un jeton d’accès présenté comme jeton de rafraîchissement', async () => {
    const { service, repository } = setup();
    const { accessToken } = await service.generateTokens(user);
    storeAsCurrent(repository, accessToken);

    await expect(service.consumeRefreshToken(accessToken)).rejects.toThrow('REFRESH_TOKEN_INVALID');
  });

  it('refuse un jeton expiré, ou illisible', async () => {
    const { service, jwt, repository } = setup();
    const expired = jwt.sign({ sub: USER_ID, typ: REFRESH_TOKEN_TYPE, exp: Math.floor(Date.now() / 1000) - 10 });
    storeAsCurrent(repository, expired);

    await expect(service.consumeRefreshToken(expired)).rejects.toThrow('REFRESH_TOKEN_INVALID');
    await expect(service.consumeRefreshToken('pas-un-jwt')).rejects.toThrow('REFRESH_TOKEN_INVALID');
    await expect(service.consumeRefreshToken('')).rejects.toThrow('REFRESH_TOKEN_INVALID');
  });

  it('refuse un jeton bien signé dont la session a expiré en base', async () => {
    const { service, repository } = setup();
    const { refreshToken } = await service.generateTokens(user);
    repository.rows[0].expiresAt = new Date(Date.now() - 1_000);

    await expect(service.consumeRefreshToken(refreshToken)).rejects.toThrow('REFRESH_TOKEN_INVALID');
  });

  it('enregistre une empreinte SHA-256 du jeton entier, jamais le jeton lui-même', async () => {
    const { service, repository } = setup();
    const { refreshToken } = await service.generateTokens(user);

    expect(repository.rows[0].token).toBe(hashRefreshToken(refreshToken));
    expect(repository.rows[0].token).not.toContain(refreshToken.slice(0, 20));
  });

  it('refuse une session enregistrée sous l’ancien hachage bcrypt (le joueur se reconnecte une fois)', async () => {
    const { service, repository, jwt } = setup();
    const refreshToken = jwt.sign({ sub: USER_ID, typ: REFRESH_TOKEN_TYPE }, { expiresIn: 600 });
    repository.rows.push({
      userId: USER_ID,
      revoked: false,
      expiresAt: new Date(Date.now() + 600_000),
      token: await bcrypt.hash(refreshToken, 4),
    });

    await expect(service.consumeRefreshToken(refreshToken)).rejects.toThrow('REFRESH_TOKEN_INVALID');
  });
});

describe('sameRefreshTokenHash', () => {
  it('compare des empreintes, et rejette celles d’un autre format', () => {
    const hash = hashRefreshToken('abc');

    expect(sameRefreshTokenHash(hash, hashRefreshToken('abc'))).toBe(true);
    expect(sameRefreshTokenHash(hash, hashRefreshToken('abd'))).toBe(false);
    expect(sameRefreshTokenHash('$2b$12$ancien', hash)).toBe(false);
    expect(sameRefreshTokenHash('', hash)).toBe(false);
  });
});

describe('TokenService.revokeSessionsOf (déconnexion)', () => {
  it('ferme les sessions du joueur du jeton d’accès, même expiré', async () => {
    const { service, repository, jwt } = setup();
    await service.generateTokens(user);
    const expired = jwt.sign({ sub: USER_ID, roles: [] }, { expiresIn: -10 });

    await service.revokeSessionsOf(expired);

    expect(repository.rows.every((row) => row.revoked)).toBe(true);
  });

  it.each([
    ['absent', undefined],
    ['vide', ''],
    ['illisible', 'pas-un-jwt'],
  ])('ne ferme rien pour un jeton %s', async (_name, token) => {
    const { service, repository } = setup();
    await service.generateTokens(user);

    await service.revokeSessionsOf(token);

    expect(repository.rows.some((row) => !row.revoked)).toBe(true);
  });

  it('ne ferme rien pour un jeton mal signé (on ne déconnecte pas quelqu’un d’autre)', async () => {
    const { service, repository } = setup();
    await service.generateTokens(user);
    const forged = new JwtService({ secret: 'pas-le-bon-secret' }).sign({ sub: USER_ID });

    await service.revokeSessionsOf(forged);

    expect(repository.rows.some((row) => !row.revoked)).toBe(true);
  });
});

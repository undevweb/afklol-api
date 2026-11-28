import { JwtService } from '@nestjs/jwt';
import { Injectable, UnauthorizedException } from '@nestjs/common';
import { UserInterface } from '../Interface/UserInterface';
import { TokensInterface } from '../Interface/TokensInterface';
import { RefreshTokenRepository } from '../Database/Repository/RefreshTokenRepository';
import type { Response } from 'express';
import { ConfigService } from '@nestjs/config';
import { EncrDecrService } from './EncrDecrService';
import { SessionRevocationService } from './SessionRevocationService';
import ms from 'ms';
import { randomUUID } from 'crypto';
import { JwtPayloadInterface } from '../Interface/JwtPayloadInterface';
import { hashRefreshToken, REFRESH_TOKEN_TYPE, sameRefreshTokenHash } from '../Function/refreshToken';

@Injectable()
export class TokenService {
  constructor(
    private jwtService: JwtService,
    private configService: ConfigService,
    protected refreshTokenRepository: RefreshTokenRepository,
    protected encrDecrService: EncrDecrService,
    private readonly sessions: SessionRevocationService,
  ) {}

  async generateTokensRes(user: UserInterface, res: Response): Promise<any> {
    const tokens = await this.generateTokens(user);

    // Tokens in the body
    if (process.env.AUTHORIZATION === 'true' || !res) {
      return { success: true, ...tokens };
    }

    // Tokens in cookies http-only
    this.generateCookiesHttponly(tokens, res);
    return { success: true };
  }

  async generateTokens(user: UserInterface): Promise<TokensInterface> {
    const roles = user.roles?.map((r) => r.label) ?? [];

    const userClear = {
      id: user.id,
      username: user.username,
      displayName: user.displayName,
      preferences: user.preferences,
      roles,
    };

    const accessPayload = {
      sub: user.id,
      username: user.username,
      displayName: user.displayName,
      roles,
      preferences: user.preferences,
    };

    const accessToken = this.jwtService.sign(accessPayload, {
      expiresIn: this.configService.getOrThrow('ACCESS_TOKEN_EXPIRE_IN'),
    });

    const refreshTtlSeconds = this.generateRefreshTtlSeconds();
    const refreshToken = this.jwtService.sign(
      // `jti` aléatoire : deux jetons émis dans la même seconde seraient sinon identiques, et un jeton déjà consommé
      // pourrait revenir sous les traits du suivant.
      { sub: user.id, typ: REFRESH_TOKEN_TYPE, jti: randomUUID() },
      { expiresIn: refreshTtlSeconds },
    );

    const expiresAt = new Date(Date.now() + refreshTtlSeconds * 1000);

    const hashedRefreshToken = hashRefreshToken(refreshToken);

    await this.refreshTokenRepository.revokeAllToken(user.id ?? '');

    await this.refreshTokenRepository.save({
      token: hashedRefreshToken,
      userId: user.id,
      expiresAt,
    });

    return { accessToken, refreshToken, user: userClear };
  }

  generateRefreshTtlSeconds(): number {
    const refreshTtlRaw = this.configService.getOrThrow('REFRESH_TOKEN_EXPIRE_IN');
    const refreshTtlMs = Number(ms(refreshTtlRaw));

    if (!refreshTtlMs) {
      throw new Error(`Invalid REFRESH_TOKEN_EXPIRE_IN: ${refreshTtlRaw}`);
    }

    return Math.floor(refreshTtlMs / 1000);
  }

  generateCookiesHttponly(tokens: TokensInterface, res: Response): void {
    const isProd = process.env.NODE_ENV === 'production';

    res.cookie('accessToken', tokens.accessToken, {
      httpOnly: true,
      secure: isProd, // true en prod
      sameSite: isProd ? 'none' : 'lax',
      maxAge: 15 * 60 * 1000,
    });

    res.cookie('refreshToken', tokens.refreshToken, {
      httpOnly: true,
      secure: isProd,
      sameSite: isProd ? 'none' : 'lax',
      maxAge: 7 * 24 * 60 * 60 * 1000,
      path: '/api/v1/auth/refresh',
    });
  }

  clearCookies(res: Response): void {
    res.clearCookie('accessToken', {
      httpOnly: true,
      path: '/',
    });

    res.clearCookie('refreshToken', {
      httpOnly: true,
      path: '/api/v1/auth/refresh',
    });
  }

  /**
   * Ferme toutes les sessions du joueur à qui appartient ce jeton d'accès (déconnexion). La signature est vérifiée, pas
   * l'expiration : un joueur qui se déconnecte après quinze minutes d'inactivité doit fermer ses sessions lui aussi. Un
   * jeton absent, illisible, mal signé ou de rafraîchissement ne ferme rien.
   */
  async revokeSessionsOf(accessToken: unknown): Promise<void> {
    if (typeof accessToken !== 'string' || accessToken === '') {
      return;
    }

    let payload: Partial<JwtPayloadInterface>;

    try {
      payload = await this.jwtService.verifyAsync<JwtPayloadInterface>(accessToken, { ignoreExpiration: true });
    } catch {
      return;
    }

    if (typeof payload?.sub === 'string' && payload.sub !== '' && payload.typ !== REFRESH_TOKEN_TYPE) {
      await this.sessions.revokeAll(payload.sub);
    }
  }

  /**
   * Vérifie un jeton de rafraîchissement et le consomme (il ne resservira pas) ; rend le joueur à qui il appartient.
   *
   * Dans l'ordre : la signature et l'expiration (sans elles, n'importe qui peut écrire un jeton au nom d'un joueur), le
   * type (un jeton d'accès ne rafraîchit pas), puis la correspondance avec le seul jeton en cours du joueur (un ancien
   * jeton, déjà remplacé, ne sert plus). Tout refus répond la même chose : 401 `REFRESH_TOKEN_INVALID`.
   */
  async consumeRefreshToken(refreshToken: string, now: Date = new Date()): Promise<string> {
    const refused = () => new UnauthorizedException('REFRESH_TOKEN_INVALID');
    let payload: Partial<JwtPayloadInterface>;

    try {
      payload = await this.jwtService.verifyAsync<JwtPayloadInterface>(refreshToken);
    } catch {
      throw refused();
    }

    if (typeof payload?.sub !== 'string' || payload.sub === '' || payload.typ !== REFRESH_TOKEN_TYPE) {
      throw refused();
    }

    const stored = await this.refreshTokenRepository.findOneBy({ userId: payload.sub, revoked: false });

    if (
      !stored?.token ||
      !stored.expiresAt ||
      stored.expiresAt < now ||
      !sameRefreshTokenHash(stored.token, hashRefreshToken(refreshToken))
    ) {
      throw refused();
    }

    stored.revoked = true;
    await this.refreshTokenRepository.save(stored);

    return payload.sub;
  }
}

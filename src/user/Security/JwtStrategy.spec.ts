import { UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { REFRESH_TOKEN_TYPE } from '../Function/refreshToken';
import { JwtStrategy } from './JwtStrategy';

/**
 * Les jetons d'accès et de rafraîchissement sont signés avec le même secret : la stratégie JWT doit refuser un jeton de
 * rafraîchissement, sinon il ouvrirait toutes les routes pendant sept jours.
 */
describe('JwtStrategy.validate', () => {
  process.env.JWT_KEY_SECRET = process.env.JWT_KEY_SECRET || 'secret-de-test';
  const strategy = new JwtStrategy({} as ConfigService);

  it('accepte un jeton d’accès et en tire l’identifiant du joueur', async () => {
    await expect(strategy.validate({ sub: 'u1', username: 'max#2140', roles: ['MEMBER'] })).resolves.toMatchObject({
      id: 'u1',
      roles: ['MEMBER'],
    });
  });

  it('refuse un jeton de rafraîchissement', async () => {
    await expect(strategy.validate({ sub: 'u1', username: '', typ: REFRESH_TOKEN_TYPE })).rejects.toBeInstanceOf(
      UnauthorizedException,
    );
  });
});

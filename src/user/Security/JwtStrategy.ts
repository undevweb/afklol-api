import { ExtractJwt, Strategy } from 'passport-jwt';
import { PassportStrategy } from '@nestjs/passport';
import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Request } from 'express';
import { JwtPayloadInterface } from '../Interface/JwtPayloadInterface';
import { REFRESH_TOKEN_TYPE } from '../Function/refreshToken';

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(private readonly configService: ConfigService) {
    super({
      jwtFromRequest: ExtractJwt.fromExtractors([
        (req: Request) => {
          // web cookie
          if (process.env.AUTHORIZATION !== 'true') return req?.cookies?.accessToken;
          return null;
        },
        // SPA / mobile
        ExtractJwt.fromAuthHeaderAsBearerToken(),
      ]),
      ignoreExpiration: false,
      secretOrKey: process.env.JWT_KEY_SECRET,
    });
  }

  async validate(payload: JwtPayloadInterface) {
    // Un jeton de rafraîchissement est signé avec le même secret : il ne doit pas ouvrir les routes pour autant.
    if (payload.typ === REFRESH_TOKEN_TYPE) {
      throw new UnauthorizedException();
    }

    return {
      ...payload,
      id: payload.sub,
    };
  }
}

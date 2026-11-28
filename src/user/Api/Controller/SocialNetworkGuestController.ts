import { ApiTags } from '@nestjs/swagger';
import { Controller, Post, Req, Res } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { RateLimiterService } from '../../Service/RateLimiterService';
import { TokenService } from '../../Service/TokenService';
import { WinstonLogger } from '../../../logger/winston-logger';
import type { Request, Response } from 'express';
import { SocialNetworkGuestManager } from '../../Manager/SocialNetworkGuestManager';
import { Public } from '../../Security/PublicDecorator';
import { tooManyRequests } from '../../Function/tooManyRequests';

/** Comptes invités par adresse IP et par heure (seulement si `TRUST_PROXY` est posé, comme pour l'inscription). */
export const GUEST_MAX_PER_IP = 20;
export const GUEST_WINDOW_MS = 60 * 60_000;

// @ApiBearerAuth()
@ApiTags('Auth')
@Controller('auth')
export class SocialNetworkGuestController {
  constructor(
    private readonly manager: SocialNetworkGuestManager,
    private tokenService: TokenService,
    private readonly limiter: RateLimiterService,
    private readonly config: ConfigService,
    protected readonly logger: WinstonLogger,
  ) {}

  @Public()
  @Post('/guest')
  async login(@Req() req: Request, @Res({ passthrough: true }) res: Response) {
    // Sans adresse IP lisible (TRUST_PROXY absent), tous les joueurs auraient la même : on ne limite pas.
    const key = this.config.get('TRUST_PROXY') && req.ip ? `guest:${req.ip}` : null;

    if (key && !this.limiter.consume(key, GUEST_MAX_PER_IP, GUEST_WINDOW_MS)) {
      throw tooManyRequests('TOO_MANY_REGISTRATIONS');
    }

    const user = await this.manager.register();
    return await this.tokenService.generateTokensRes(user, res);
  }
}

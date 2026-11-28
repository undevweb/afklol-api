import { ApiTags } from '@nestjs/swagger';
import { Body, Controller, Post, Request, Res, UnauthorizedException } from '@nestjs/common';
import { WinstonLogger } from '../../../logger/winston-logger';
import { AbstractAppController } from '../../../app/Api/Controller/AbstractAppController';
import { UserManager } from '../../Manager/UserManager';
import { UserInterface } from '../../Interface/UserInterface';
import { TokenService } from '../../Service/TokenService';
import type { Response } from 'express';
import { RefreshTokenDto } from '../Dto/RefreshTokenDto';
import { Public } from '../../Security/PublicDecorator';

@ApiTags('Auth')
@Controller('auth')
export class RefreshTokenController extends AbstractAppController<UserInterface> {
  constructor(
    protected manager: UserManager,
    private tokenService: TokenService,
    protected readonly logger: WinstonLogger,
  ) {
    super();
  }

  @Public()
  @Post('/refresh')
  async refresh(@Body() body: RefreshTokenDto, @Request() req, @Res({ passthrough: true }) res: Response) {
    const refreshToken: unknown =
      process.env.AUTHORIZATION === 'true'
        ? body.refreshToken // SPA
        : req.cookies?.refreshToken; // web classique

    if (typeof refreshToken !== 'string' || !refreshToken) throw new UnauthorizedException('REFRESH_TOKEN_REQUIRED');

    // Vérifié (signature, expiration, type, jeton en cours du joueur) avant d'en lire quoi que ce soit.
    const userId = await this.tokenService.consumeRefreshToken(refreshToken);

    const user = await this.manager.getById(userId);
    if (!user) throw new UnauthorizedException('USER_NOT_FOUND');

    return await this.tokenService.generateTokensRes(user, res);
  }
}

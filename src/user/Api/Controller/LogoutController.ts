import { Controller, Post, Req, Res } from '@nestjs/common';
import type { Request, Response } from 'express';
import { ApiTags } from '@nestjs/swagger';
import { TokenService } from '../../Service/TokenService';
import { Public } from '../../Security/PublicDecorator';

@ApiTags('Auth')
@Controller('auth')
export class LogoutController {
  constructor(private tokenService: TokenService) {}

  /**
   * Publique volontairement : exigée authentifiée, elle répondrait 401 avec un jeton d'accès expiré (15 min) et
   * laisserait le cookie de rafraîchissement en place : la session reviendrait au rechargement de la page.
   *
   * Elle efface les cookies **et ferme les sessions en base** : sans cela, une copie du jeton de rafraîchissement
   * (volée avant la déconnexion) resterait valable jusqu'à sept jours. Le cookie de rafraîchissement n'arrive pas ici
   * (il est limité à `/auth/refresh`) : c'est le jeton d'accès qui dit qui se déconnecte, signature vérifiée, même
   * expiré.
   */
  @Public()
  @Post('logout')
  async logout(@Req() req: Request, @Res({ passthrough: true }) res: Response) {
    await this.tokenService.revokeSessionsOf((req.cookies as Record<string, unknown> | undefined)?.accessToken);
    this.tokenService.clearCookies(res);
    return { message: 'Logged out', success: true };
  }
}

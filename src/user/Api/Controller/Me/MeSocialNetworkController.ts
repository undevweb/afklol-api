import { ApiTags } from '@nestjs/swagger';
import { Body, Controller, Delete, Get, Param, Post, Request, Res } from '@nestjs/common';
import type { Response } from 'express';

import { SocialNetworkManager } from '../../../Manager/SocialNetworkManager';
import { SocialAccountService } from '../../../Service/SocialAccountService';
import { SocialProviderRegistryService } from '../../../Service/SocialProviderRegistryService';
import { TokenService } from '../../../Service/TokenService';
import { SocialNetworkDto } from '../../Dto/SocialNetworkDto';

@ApiTags('Me')
@Controller('me/social-networks')
export class MeSocialNetworkController {
  constructor(
    protected manager: SocialNetworkManager,
    protected accounts: SocialAccountService,
    protected registry: SocialProviderRegistryService,
    protected tokenService: TokenService,
  ) {}

  @Get()
  async getList(@Request() req: { user: { id: string } }): Promise<string[]> {
    return (await this.manager.findUserSocialNetworks(req.user.id)).map((sn) => sn.provider ?? '');
  }

  /**
   * Lie un compte (Google, Discord, Facebook, X) au joueur connecté, sans le déconnecter : le joueur est celui du
   * jeton, jamais un identifiant reçu. Les jetons sont renouvelés ensuite (un invité devient membre : ses rôles
   * ont changé).
   */
  @Post(':provider/link')
  async link(
    @Request() req: { user: { id: string } },
    @Res({ passthrough: true }) res: Response,
    @Param('provider') provider: string,
    @Body() body: SocialNetworkDto,
  ) {
    const user = await this.registry.get(provider).link(req.user.id, body.code, body.codeVerifier);

    return (await this.tokenService.generateTokensRes(user, res)) as { success: boolean };
  }

  /** Délie un compte (Google...) du joueur connecté, à condition qu'il lui reste une autre façon de se connecter. */
  @Delete(':provider')
  async unlink(
    @Request() req: { user: { id: string } },
    @Param('provider') provider: string,
  ): Promise<{ success: true }> {
    await this.accounts.unlink(req.user.id, provider);

    return { success: true };
  }
}

import { Body, Controller, Param, Post, Res } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import type { Response } from 'express';
import { Public } from '../../Security/PublicDecorator';
import { SocialProviderRegistryService } from '../../Service/SocialProviderRegistryService';
import { TokenService } from '../../Service/TokenService';
import { SocialNetworkDto } from '../Dto/SocialNetworkDto';

/**
 * Connexion par un fournisseur (Google, Discord, Facebook, X) : `/auth/:provider/connect`. Une seule route pour tous,
 * le fournisseur nommé par l'adresse est cherché dans le carnet (404 s'il n'existe pas).
 */
@ApiTags('Auth')
@Controller('auth')
export class SocialNetworkConnectController {
  constructor(
    private readonly registry: SocialProviderRegistryService,
    private readonly tokenService: TokenService,
  ) {}

  @Public()
  @Post(':provider/connect')
  async connect(
    @Res({ passthrough: true }) res: Response,
    @Param('provider') provider: string,
    @Body() body: SocialNetworkDto,
  ) {
    const { user, linkedExisting } = await this.registry.get(provider).connect(body.code, body.codeVerifier);
    const tokens = (await this.tokenService.generateTokensRes(user, res)) as Record<string, unknown>;

    // Le front prévient le joueur quand sa connexion vient de le rattacher à un compte qu'il avait déjà.
    return { ...tokens, linkedExisting };
  }
}

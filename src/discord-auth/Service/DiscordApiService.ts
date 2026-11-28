import { BadRequestException, Injectable } from '@nestjs/common';
import { SocialNetworkApiServiceInterface } from '../../user/Interface/SocialNetworkApiServiceInterface';
import type { SocialNetworkAccessTokenInterface } from '../../user/Interface/SocialNetworkAccessTokenInterface';
import { getJson, identifier, postForm, text } from '../../user/Function/socialHttp';
import { SocialNetworkDiscordInterface } from '../Interface/SocialNetworkDiscordInterface';

/**
 * Connexion Discord (OAuth 2.0, scopes `identify email`). Discord dit lui-même si l'adresse est vérifiée (`verified`) :
 * c'est le seul fournisseur, avec Google, dont l'adresse permet de rapprocher un compte existant.
 */
@Injectable()
export class DiscordApiService implements SocialNetworkApiServiceInterface<SocialNetworkDiscordInterface> {
  async connect(
    client_id: string,
    client_secret: string,
    redirect_uri: string,
    code: string,
  ): Promise<SocialNetworkAccessTokenInterface> {
    const token = await postForm('https://discord.com/api/oauth2/token', {
      client_id,
      client_secret,
      grant_type: 'authorization_code',
      code,
      redirect_uri,
    });

    const accessToken = text(token.access_token);

    if (!accessToken) {
      throw new BadRequestException('SOCIAL_CODE_REJECTED');
    }

    return { accessToken, accessTokenType: text(token.token_type) ?? 'Bearer' };
  }

  async me(token: SocialNetworkAccessTokenInterface): Promise<SocialNetworkDiscordInterface> {
    const user = await getJson('https://discord.com/api/users/@me', token.accessToken ?? '');
    const id = identifier(user.id);
    const avatarHash = text(user.avatar);

    return {
      providerId: id,
      username: text(user.global_name) ?? text(user.username),
      avatar: id && avatarHash ? `https://cdn.discordapp.com/avatars/${id}/${avatarHash}.png` : undefined,
      email: text(user.email),
      // Discord certifie l'adresse par un booléen ; sans lui (ou autre chose que « vrai »), elle ne prouve rien.
      emailVerified: user.verified === true,
    };
  }
}

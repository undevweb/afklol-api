import { BadRequestException, Injectable } from '@nestjs/common';
import { SocialNetworkApiServiceInterface } from '../../user/Interface/SocialNetworkApiServiceInterface';
import type { SocialNetworkAccessTokenInterface } from '../../user/Interface/SocialNetworkAccessTokenInterface';
import { getJson, identifier, postForm, text } from '../../user/Function/socialHttp';
import { SocialNetworkTwitterInterface } from '../Interface/SocialNetworkTwitterInterface';

/**
 * Connexion X (Twitter), OAuth 2.0 avec PKCE (scopes `users.read tweet.read`). X ne donne pas l'adresse e-mail par ce
 * parcours : un compte X n'est jamais rapproché d'un compte existant, il se lie depuis le profil.
 */
@Injectable()
export class TwitterApiService implements SocialNetworkApiServiceInterface<SocialNetworkTwitterInterface> {
  async connect(
    client_id: string,
    client_secret: string,
    redirect_uri: string,
    code: string,
    codeVerifier?: string,
  ): Promise<SocialNetworkAccessTokenInterface> {
    // PKCE n'est pas facultatif chez X : sans la preuve, l'échange serait refusé de toute façon.
    if (!codeVerifier) {
      throw new BadRequestException('SOCIAL_CODE_REJECTED');
    }

    const basic = Buffer.from(`${client_id}:${client_secret}`).toString('base64');
    const token = await postForm(
      'https://api.twitter.com/2/oauth2/token',
      { code, grant_type: 'authorization_code', client_id, redirect_uri, code_verifier: codeVerifier },
      { Authorization: `Basic ${basic}` },
    );

    const accessToken = text(token.access_token);

    if (!accessToken) {
      throw new BadRequestException('SOCIAL_CODE_REJECTED');
    }

    return { accessToken, accessTokenType: text(token.token_type) ?? 'bearer' };
  }

  async me(token: SocialNetworkAccessTokenInterface): Promise<SocialNetworkTwitterInterface> {
    const body = await getJson(
      'https://api.twitter.com/2/users/me?user.fields=profile_image_url',
      token.accessToken ?? '',
    );
    const user = (body.data ?? {}) as Record<string, unknown>;

    return {
      providerId: identifier(user.id),
      username: text(user.username) ?? text(user.name),
      avatar: text(user.profile_image_url),
      emailVerified: false,
    };
  }
}

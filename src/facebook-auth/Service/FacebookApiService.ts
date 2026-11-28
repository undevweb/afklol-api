import { BadRequestException, Injectable } from '@nestjs/common';
import { SocialNetworkApiServiceInterface } from '../../user/Interface/SocialNetworkApiServiceInterface';
import type { SocialNetworkAccessTokenInterface } from '../../user/Interface/SocialNetworkAccessTokenInterface';
import { getJson, identifier, postForm, text } from '../../user/Function/socialHttp';
import { SocialNetworkFacebookInterface } from '../Interface/SocialNetworkFacebookInterface';

/** Version de l'API Graph de Facebook : à relever avant qu'elle ne soit retirée (Facebook en publie une par an). */
export const FACEBOOK_GRAPH_VERSION = 'v21.0';

/**
 * Connexion Facebook (scopes `public_profile email`). Facebook ne certifie pas que son titulaire contrôle l'adresse
 * qu'il renvoie : elle n'est donc **jamais** prise pour preuve (`emailVerified` est toujours faux), et ne sert ni à
 * rapprocher un compte existant ni à remplir celui d'un nouveau venu. Lier Facebook se fait depuis le profil.
 */
@Injectable()
export class FacebookApiService implements SocialNetworkApiServiceInterface<SocialNetworkFacebookInterface> {
  async connect(
    client_id: string,
    client_secret: string,
    redirect_uri: string,
    code: string,
  ): Promise<SocialNetworkAccessTokenInterface> {
    const token = await postForm(`https://graph.facebook.com/${FACEBOOK_GRAPH_VERSION}/oauth/access_token`, {
      client_id,
      client_secret,
      redirect_uri,
      code,
    });

    const accessToken = text(token.access_token);

    if (!accessToken) {
      throw new BadRequestException('SOCIAL_CODE_REJECTED');
    }

    return { accessToken, accessTokenType: text(token.token_type) ?? 'Bearer' };
  }

  async me(token: SocialNetworkAccessTokenInterface): Promise<SocialNetworkFacebookInterface> {
    const user = await getJson(
      `https://graph.facebook.com/${FACEBOOK_GRAPH_VERSION}/me?fields=id,name,email`,
      token.accessToken ?? '',
    );

    return {
      providerId: identifier(user.id),
      username: text(user.name),
      email: text(user.email),
      emailVerified: false,
    };
  }
}

import { Injectable } from '@nestjs/common';
import { SocialNetworkGoogleInterface } from '../Interface/SocialNetworkGoogleInterface';
import { SocialNetworkApiServiceInterface } from '../../user/Interface/SocialNetworkApiServiceInterface';
import type { SocialNetworkAccessTokenInterface } from '../../user/Interface/SocialNetworkAccessTokenInterface';

/** Ce que Google répond à l'échange du code contre un jeton. */
interface GoogleTokenResponse {
  error?: string;
  access_token: string;
  token_type: string;
}

/** Ce que Google répond à `userinfo` (OpenID Connect). `email_verified` arrive en booléen, parfois en texte. */
interface GoogleUserInfo {
  sub?: string;
  name?: string;
  given_name?: string;
  family_name?: string;
  picture?: string;
  email?: string;
  email_verified?: boolean | string;
}

@Injectable()
export class GoogleApiService implements SocialNetworkApiServiceInterface<SocialNetworkGoogleInterface> {
  async connect(
    client_id: string,
    client_secret: string,
    redirect_uri: string,
    code: string,
  ): Promise<SocialNetworkAccessTokenInterface> {
    try {
      const res = await fetch('https://oauth2.googleapis.com/token', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({
          client_id,
          client_secret,
          code,
          grant_type: 'authorization_code',
          redirect_uri,
        }).toString(),
      });

      const resToken = (await res.json()) as GoogleTokenResponse;

      if (resToken.error) {
        throw new Error(`Google connect failed: ${JSON.stringify(resToken)}`);
      }

      return {
        accessToken: resToken.access_token,
        accessTokenType: resToken.token_type,
      };
    } catch (e) {
      console.error('Fetch to Google failed:', e);
      throw e;
    }
  }

  /**
   *
   * }
   */
  async me(token: SocialNetworkAccessTokenInterface): Promise<SocialNetworkGoogleInterface> {
    const res = await fetch(`https://openidconnect.googleapis.com/v1/userinfo`, {
      method: 'GET', // *GET, POST, PUT, DELETE, etc.
      headers: {
        authorization: `${token.accessTokenType} ${token.accessToken}`,
      },
    });

    const resJson = (await res.json()) as GoogleUserInfo;

    return {
      username: resJson.name,
      name: resJson.name,
      givenName: resJson.given_name,
      familyName: resJson.family_name,
      providerId: resJson.sub,
      accessToken: token.accessToken,
      avatar: resJson.picture,
      email: resJson.email,
      // Google l'envoie en booléen, parfois en texte : seule la valeur « vrai » certifie l'adresse.
      emailVerified: resJson.email_verified === true || resJson.email_verified === 'true',
    };
  }
}

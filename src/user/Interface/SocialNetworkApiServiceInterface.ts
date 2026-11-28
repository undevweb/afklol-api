import { SocialNetworkAccessTokenInterface } from './SocialNetworkAccessTokenInterface';

export interface SocialNetworkApiServiceInterface<T> {
  connect(
    client_id: string,
    client_secret: string,
    redirect_uri: string,
    code: string,
    /** Preuve PKCE (RFC 7636), pour les fournisseurs qui l'exigent (X / Twitter). */
    codeVerifier?: string,
  ): Promise<SocialNetworkAccessTokenInterface>;

  me(token: SocialNetworkAccessTokenInterface): Promise<T>;
}

import { SocialNetworkInterface } from '../../user/Interface/SocialNetworkInterface';

/** Ce que Facebook dit de la personne qui se connecte. Rien de cela n'est enregistré, hors l'identifiant du compte. */
export interface SocialNetworkFacebookInterface extends SocialNetworkInterface {
  username?: string;
}

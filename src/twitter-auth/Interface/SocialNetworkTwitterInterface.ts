import { SocialNetworkInterface } from '../../user/Interface/SocialNetworkInterface';

/** Ce que Twitter dit de la personne qui se connecte. Rien de cela n'est enregistré, hors l'identifiant du compte. */
export interface SocialNetworkTwitterInterface extends SocialNetworkInterface {
  username?: string;
  avatar?: string;
}

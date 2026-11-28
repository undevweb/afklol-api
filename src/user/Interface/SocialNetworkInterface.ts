import { UserInterface } from './UserInterface';

export interface SocialNetworkInterface {
  id?: string;
  provider?: string;
  providerId?: string;
  /** Adresse donnée par le fournisseur à la connexion : sert à rapprocher les comptes, n'est pas conservée. */
  email?: string;
  /** Le fournisseur certifie que son titulaire contrôle cette adresse. */
  emailVerified?: boolean;
  user?: UserInterface;
}

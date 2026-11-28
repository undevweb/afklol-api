import { SocialNetworkInterface } from './SocialNetworkInterface';
import { UserInterface } from './UserInterface';

export interface SocialNetworkLocalInterface extends SocialNetworkInterface {
  username?: string;
  password?: string;
  email?: string;
  avatar?: string;
  user?: UserInterface;
}

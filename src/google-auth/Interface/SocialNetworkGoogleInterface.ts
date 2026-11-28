import { SocialNetworkInterface } from '../../user/Interface/SocialNetworkInterface';

export interface SocialNetworkGoogleInterface extends SocialNetworkInterface {
  username?: string;
  name?: string;
  givenName?: string;
  familyName?: string;
  email?: string;
  avatar?: string;
  accessToken?: string;
}

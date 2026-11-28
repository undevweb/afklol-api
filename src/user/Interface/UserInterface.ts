import { RoleInterface } from './RoleInterface';
import { SocialNetworkInterface } from './SocialNetworkInterface';

export interface UserInterface {
  id?: string;
  displayName?: string;
  discriminator?: string;
  username?: string;
  slug?: string;
  email?: string;
  emailVerified?: boolean;
  emailVerificationToken?: string | null;
  passwordResetToken?: string | null;
  passwordResetTokenExpiresAt?: Date | null;
  avatar?: string;
  roles?: RoleInterface[];
  preferences?: any[];
  socialNetworks?: SocialNetworkInterface[];
}

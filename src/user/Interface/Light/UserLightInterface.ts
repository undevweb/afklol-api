export interface UserLightInterface {
  id?: string;
  displayName?: string;
  discriminator?: string;
  username?: string;
  slug?: string;
  email?: string;
  emailVerified?: boolean;
  avatar?: string;
  roles?: string[];
  socialNetworks?: string[];
  preferences?: any[];
}

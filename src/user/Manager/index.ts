import { RefreshTokenManager } from './RefreshTokenManager';
import { RoleManager } from './RoleManager';
import { SocialNetworkGuestManager } from './SocialNetworkGuestManager';
import { SocialNetworkLocalManager } from './SocialNetworkLocalManager';
import { SocialNetworkManager } from './SocialNetworkManager';
import { UserManager } from './UserManager';

export const MANAGERS = [
  RefreshTokenManager,
  RoleManager,
  SocialNetworkGuestManager,
  SocialNetworkLocalManager,
  SocialNetworkManager,
  UserManager,
];

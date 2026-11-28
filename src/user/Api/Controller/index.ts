import { LogoutController } from './LogoutController';
import { MeEmailController } from './Me/MeEmailController';
import { MeSocialNetworkController } from './Me/MeSocialNetworkController';
import { RefreshTokenController } from './RefreshTokenController';
import { RoleController } from './RoleController';
import { SocialNetworkConnectController } from './SocialNetworkConnectController';
import { SocialNetworkGuestController } from './SocialNetworkGuestController';
import { SocialNetworkLocalController } from './SocialNetworkLocalController';
import { UserController } from './UserController';

export const CONTROLLERS = [
  LogoutController,
  MeEmailController,
  MeSocialNetworkController,
  RefreshTokenController,
  RoleController,
  SocialNetworkConnectController,
  SocialNetworkGuestController,
  SocialNetworkLocalController,
  UserController,
];

import { RefreshTokenRepository } from './RefreshTokenRepository';
import { RoleRepository } from './RoleRepository';
import { SocialNetworkGuestRepository } from './SocialNetworkGuestRepository';
import { SocialNetworkLocalRepository } from './SocialNetworkLocalRepository';
import { SocialNetworkRepository } from './SocialNetworkRepository';
import { UserRepository } from './UserRepository';

export const REPOSITORIES = [
  RefreshTokenRepository,
  RoleRepository,
  SocialNetworkGuestRepository,
  SocialNetworkLocalRepository,
  SocialNetworkRepository,
  UserRepository,
];

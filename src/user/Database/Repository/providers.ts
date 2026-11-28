import { DataSource } from 'typeorm';
import { RefreshTokenEntity } from '../Entity/RefreshTokenEntity';
import { RoleEntity } from '../Entity/RoleEntity';
import { SocialNetworkGuestEntity } from '../Entity/SocialNetworkGuestEntity';
import { SocialNetworkLocalEntity } from '../Entity/SocialNetworkLocalEntity';
import { SocialNetworkEntity } from '../Entity/SocialNetworkEntity';
import { UserEntity } from '../Entity/UserEntity';

export const PROVIDERS = [
  { name: 'REFRESH_TOKEN', entity: RefreshTokenEntity },
  { name: 'ROLE', entity: RoleEntity },
  { name: 'SOCIAL_NETWORK_GUEST', entity: SocialNetworkGuestEntity },
  { name: 'SOCIAL_NETWORK_LOCAL', entity: SocialNetworkLocalEntity },
  { name: 'SOCIAL_NETWORK', entity: SocialNetworkEntity },
  { name: 'USER', entity: UserEntity },
].map((repo) => ({
  provide: repo.name + '_REPOSITORY',
  useFactory: (dataSource: DataSource) => dataSource.getRepository(repo.entity),
  inject: ['DATA_SOURCE'],
}));

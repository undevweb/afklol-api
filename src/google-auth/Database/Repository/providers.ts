import { DataSource } from 'typeorm';
import { SocialNetworkGoogleEntity } from '../Entity/SocialNetworkGoogleEntity';

export const PROVIDERS = [{ name: 'SOCIAL_NETWORK_GOOGLE', entity: SocialNetworkGoogleEntity }].map((repo) => ({
  provide: repo.name + '_REPOSITORY',
  useFactory: (dataSource: DataSource) => dataSource.getRepository(repo.entity),
  inject: ['DATA_SOURCE'],
}));

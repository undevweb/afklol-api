import { DataSource } from 'typeorm';
import { SocialNetworkTwitterEntity } from '../Entity/SocialNetworkTwitterEntity';

export const PROVIDERS = [{ name: 'SOCIAL_NETWORK_TWITTER', entity: SocialNetworkTwitterEntity }].map((repo) => ({
  provide: repo.name + '_REPOSITORY',
  useFactory: (dataSource: DataSource) => dataSource.getRepository(repo.entity),
  inject: ['DATA_SOURCE'],
}));

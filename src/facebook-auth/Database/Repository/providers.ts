import { DataSource } from 'typeorm';
import { SocialNetworkFacebookEntity } from '../Entity/SocialNetworkFacebookEntity';

export const PROVIDERS = [{ name: 'SOCIAL_NETWORK_FACEBOOK', entity: SocialNetworkFacebookEntity }].map((repo) => ({
  provide: repo.name + '_REPOSITORY',
  useFactory: (dataSource: DataSource) => dataSource.getRepository(repo.entity),
  inject: ['DATA_SOURCE'],
}));

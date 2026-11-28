import { DataSource } from 'typeorm';
import { SocialNetworkDiscordEntity } from '../Entity/SocialNetworkDiscordEntity';

export const PROVIDERS = [{ name: 'SOCIAL_NETWORK_DISCORD', entity: SocialNetworkDiscordEntity }].map((repo) => ({
  provide: repo.name + '_REPOSITORY',
  useFactory: (dataSource: DataSource) => dataSource.getRepository(repo.entity),
  inject: ['DATA_SOURCE'],
}));

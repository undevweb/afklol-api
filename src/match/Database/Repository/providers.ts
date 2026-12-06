import { DataSource } from 'typeorm';
import { RiotAccountEntity } from '../Entity/RiotAccountEntity';
import { RiotCacheEntity } from '../Entity/RiotCacheEntity';

export const PROVIDERS = [
  { name: 'RIOT_ACCOUNT', entity: RiotAccountEntity },
  { name: 'RIOT_CACHE', entity: RiotCacheEntity },
].map((repo) => ({
  provide: repo.name + '_REPOSITORY',
  useFactory: (dataSource: DataSource) => dataSource.getRepository(repo.entity),
  inject: ['DATA_SOURCE'],
}));

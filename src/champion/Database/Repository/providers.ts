import { DataSource } from 'typeorm';
import { ChampionEntity } from '../Entity/ChampionEntity';
import { ItemEntity } from '../Entity/ItemEntity';
import { SkinEntity } from '../Entity/SkinEntity';
import { VersionEntity } from '../Entity/VersionEntity';

export const PROVIDERS = [
  { name: 'CHAMPION', entity: ChampionEntity },
  { name: 'ITEM', entity: ItemEntity },
  { name: 'SKIN', entity: SkinEntity },
  { name: 'VERSION', entity: VersionEntity },
].map((repo) => ({
  provide: repo.name + '_REPOSITORY',
  useFactory: (dataSource: DataSource) => dataSource.getRepository(repo.entity),
  inject: ['DATA_SOURCE'],
}));

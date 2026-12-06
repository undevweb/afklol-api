import { DataSource } from 'typeorm';
import { CompositionEntity } from '../Entity/CompositionEntity';

export const PROVIDERS = [{ name: 'COMPOSITION', entity: CompositionEntity }].map((repo) => ({
  provide: repo.name + '_REPOSITORY',
  useFactory: (dataSource: DataSource) => dataSource.getRepository(repo.entity),
  inject: ['DATA_SOURCE'],
}));

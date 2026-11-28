import 'dotenv/config';
import { DataSource } from 'typeorm';

// DataSource dédiée au CLI TypeORM (migration:generate / migration:run / migration:revert).
// Sépare de src/database/database.providers.ts (utilisé par l'app NestJS elle-même) car le CLI
// tourne hors du contexte Nest (pas de ConfigService disponible) — on lit process.env directement,
// chargé via dotenv/config depuis le .env courant.

const isProduction = process.env.ENVIRONMENT === 'production';

export default new DataSource({
  type: 'postgres',
  host: process.env.DB_HOST ?? 'localhost',
  port: parseInt(process.env.DB_PORT ?? '5432', 10),
  username: process.env.DB_USERNAME ?? 'postgres',
  password: process.env.DB_PASSWORD ?? 'postgres',
  database: process.env.DB_DATABASE_NAME ?? 'mydb',
  entityPrefix: process.env.DB_PREFIXE ?? '',
  entities: [__dirname + '/**/Database/Entity/**/*Entity{.ts,.js}'],
  migrations: [__dirname + '/database/migrations/*{.ts,.js}'],
  synchronize: false,
  logging: isProduction ? ['error'] : ['query', 'error'],
});

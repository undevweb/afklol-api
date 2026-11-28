import { ConfigService } from '@nestjs/config';
import { DataSource } from 'typeorm';

export const databaseProviders = [
  {
    provide: 'DATA_SOURCE',
    inject: [ConfigService],
    useFactory: async (configService: ConfigService): Promise<DataSource> => {
      // NODE_ENV=production vient de Dockerfile.prod, utilisée aussi bien pour staging
      // que pour la prod : synchronize doit rester désactivé dans les deux cas, seule
      // ENVIRONMENT permet de les distinguer ensuite (cf. UserSeederService).
      const isProduction =
        configService.get('ENVIRONMENT') === 'production' || configService.get('NODE_ENV') === 'production';

      const dataSource = new DataSource({
        type: 'postgres',
        host: configService.get('DB_HOST', 'localhost'),
        port: configService.get<number>('DB_PORT', 5432),
        username: configService.get('DB_USERNAME', 'postgres'),
        password: configService.get('DB_PASSWORD', 'postgres'),
        database: configService.get('DB_DATABASE_NAME', 'mydb'),
        entityPrefix: configService.get('DB_PREFIXE', ''),
        entities: [__dirname + '/../**/Database/Entity/**/*Entity{.ts,.js}'],
        synchronize: !isProduction,
        // 'query' retiré : avec logger:'file' (supprimé depuis, voir docs/production-logging.md)
        // ça partait silencieusement dans ormlogs.log et personne ne le voyait jamais. Une fois
        // repassé sur le logger console par défaut, ça inonde le terminal de `npm run dev`
        // (surtout les requêtes d'introspection de schéma que synchronize:true fait au
        // démarrage). Si besoin de déboguer le SQL généré ponctuellement, remettre 'query' ici
        // temporairement plutôt que de le garder actif en permanence.
        logging: ['error'],
        maxQueryExecutionTime: 1000,
      });

      if (!dataSource.isInitialized) {
        await dataSource.initialize();
      }

      return dataSource;
    },
  },
];

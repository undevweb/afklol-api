import { NestFactory } from '@nestjs/core';
import { AppModule } from '../app.module';
import { ChampionSyncService } from '../champion/Service/ChampionSyncService';

/**
 * Importe les champions depuis Riot. Lancée à la main (ou par une tâche planifiée du serveur), jamais en HTTP.
 *
 *   pnpm run champions -- update      catalogue (Data Dragon) : rien à faire si la version est déjà importée
 *   pnpm run champions -- free        rotation gratuite de la semaine (exige RIOT_API_KEY)
 *   docker compose exec api node dist/cli/champions.js update     (serveur)
 */
const USAGE = 'Usage : champions <update|free>';

async function main(): Promise<void> {
  const verb = process.argv.slice(2).find((arg) => arg !== '--');

  if (verb !== 'update' && verb !== 'free') {
    console.error(USAGE);
    process.exit(1);
  }

  const app = await NestFactory.createApplicationContext(AppModule, { logger: ['error', 'warn'] });

  try {
    const sync = app.get(ChampionSyncService);

    if (verb === 'update') {
      await sync.update(console.log);
    } else {
      const keys = await sync.updateFreeRotation();

      console.log(`Rotation gratuite mise à jour : ${keys.length} champions.`);
    }
  } finally {
    await app.close();
  }
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});

import { Module } from '@nestjs/common';
import { DatabaseModule } from '../database/database.module';
import { LoggerModule } from '../logger/logger.module';
import { UserModule } from '../user/user.module';
import { REPOSITORIES } from './Database/Repository';
import { PROVIDERS } from './Database/Repository/providers';
import { MANAGERS } from './Manager';
import { SERVICES } from './Service';

/**
 * Connexion et liaison de compte avec Discord. Fournisseur facultatif : le retirer = supprimer ce dossier et sa ligne
 * dans `app.module.ts` (voir README, « Fournisseurs de connexion »). Inactif tant que DISCORD_CLIENT_ID/_CLIENT_SECRET/
 * _REDIRECT_URI ne sont pas renseignés (la route répond alors SOCIAL_PROVIDER_NOT_CONFIGURED).
 */
@Module({
  imports: [DatabaseModule, LoggerModule, UserModule],
  providers: [...MANAGERS, ...PROVIDERS, ...REPOSITORIES, ...SERVICES],
})
export class DiscordAuthModule {}

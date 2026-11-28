import { Module } from '@nestjs/common';
import { DatabaseModule } from '../database/database.module';
import { LoggerModule } from '../logger/logger.module';
import { UserModule } from '../user/user.module';
import { REPOSITORIES } from './Database/Repository';
import { PROVIDERS } from './Database/Repository/providers';
import { MANAGERS } from './Manager';
import { SERVICES } from './Service';

/**
 * Connexion et liaison de compte avec Facebook. Fournisseur facultatif : le retirer = supprimer ce dossier et sa ligne
 * dans `app.module.ts` (voir README, « Fournisseurs de connexion »). Inactif tant que FACEBOOK_CLIENT_ID,
 * FACEBOOK_CLIENT_SECRET et FACEBOOK_REDIRECT_URI ne sont pas renseignés (SOCIAL_PROVIDER_NOT_CONFIGURED).
 */
@Module({
  imports: [DatabaseModule, LoggerModule, UserModule],
  providers: [...MANAGERS, ...PROVIDERS, ...REPOSITORIES, ...SERVICES],
})
export class FacebookAuthModule {}

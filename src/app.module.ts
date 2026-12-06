import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { LoggerModule } from './logger/logger.module';
import { DatabaseModule } from './database/database.module';
import { ChampionModule } from './champion/champion.module';
import { CompositionModule } from './composition/composition.module';
import { MatchModule } from './match/match.module';
import { UserModule } from './user/user.module';
import { GoogleAuthModule } from './google-auth/google-auth.module';
import { DiscordAuthModule } from './discord-auth/discord-auth.module';
import { FacebookAuthModule } from './facebook-auth/facebook-auth.module';
import { TwitterAuthModule } from './twitter-auth/twitter-auth.module';
import { MailTemplateModule } from './mail/mail-template.module';
import { AccountModule } from './account/account.module';
import { GLOBAL_AUTH_GUARDS } from './user/Security';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: '.env',
    }),
    DatabaseModule,
    LoggerModule,
    MailTemplateModule,
    ChampionModule,
    CompositionModule,
    MatchModule,
    UserModule,
    AccountModule,
    // Fournisseurs de connexion : un module chacun, facultatifs (retirer = supprimer le dossier et la ligne).
    GoogleAuthModule,
    DiscordAuthModule,
    FacebookAuthModule,
    TwitterAuthModule,
  ],
  // Sécurisé par défaut : toute route exige un jeton valide, sauf @Public() ; @Roles(...) restreint par rôle.
  providers: [...GLOBAL_AUTH_GUARDS],
})
export class AppModule {}

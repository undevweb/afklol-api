import { Module } from '@nestjs/common';
import { ChampionModule } from '../champion/champion.module';
import { DatabaseModule } from '../database/database.module';
import { LoggerModule } from '../logger/logger.module';
import { CONTROLLERS } from './Api/Controller';
import { REPOSITORIES } from './Database/Repository';
import { PROVIDERS } from './Database/Repository/providers';
import { MANAGERS } from './Manager';
import { SERVICES } from './Service';

@Module({
  imports: [DatabaseModule, LoggerModule, ChampionModule],
  controllers: [...CONTROLLERS],
  providers: [...MANAGERS, ...PROVIDERS, ...REPOSITORIES, ...SERVICES],
  exports: [...SERVICES],
})
export class CompositionModule {}

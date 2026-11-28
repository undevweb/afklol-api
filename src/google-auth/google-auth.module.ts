import { Module } from '@nestjs/common';
import { LoggerModule } from '../logger/logger.module';
import { DatabaseModule } from '../database/database.module';
import { REPOSITORIES } from './Database/Repository';
import { PROVIDERS } from './Database/Repository/providers';
import { MANAGERS } from './Manager';
import { SERVICES } from './Service';
import { UserModule } from '../user/user.module';

@Module({
  imports: [DatabaseModule, LoggerModule, UserModule],
  providers: [...MANAGERS, ...PROVIDERS, ...REPOSITORIES, ...SERVICES],
})
export class GoogleAuthModule {}

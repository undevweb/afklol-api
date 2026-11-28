import { Module } from '@nestjs/common';
import { LoggerModule } from '../logger/logger.module';
import { DatabaseModule } from '../database/database.module';
import { REPOSITORIES } from './Database/Repository';
import { PROVIDERS } from './Database/Repository/providers';
import { MANAGERS } from './Manager';
import { CONTROLLERS } from './Api/Controller';
import { SERVICES } from './Service';
import { JwtModule, JwtModuleOptions } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { PassportModule } from '@nestjs/passport';
import { StringValue } from 'ms';
import { SECURITY } from './Security';
import { UserSeederService } from './Seeder/UserSeederService';

@Module({
  imports: [
    DatabaseModule,
    LoggerModule,
    PassportModule.register({ defaultStrategy: 'jwt' }),
    JwtModule.registerAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService): JwtModuleOptions => ({
        secret: config.getOrThrow<string>('JWT_KEY_SECRET'),
        signOptions: {
          expiresIn: config.get<StringValue>('JWT_EXPIRES_IN', '36000s' as StringValue),
        },
      }),
    }),
  ],
  controllers: [...CONTROLLERS],
  providers: [...MANAGERS, ...PROVIDERS, ...REPOSITORIES, ...SERVICES, ...SECURITY, UserSeederService],
  exports: [...MANAGERS, ...PROVIDERS, ...REPOSITORIES, ...SERVICES, ...SECURITY],
})
export class UserModule {}

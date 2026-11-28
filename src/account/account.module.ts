import { Module } from '@nestjs/common';
import { DatabaseModule } from '../database/database.module';
import { UserModule } from '../user/user.module';
import { CONTROLLERS } from './Api/Controller';
import { SERVICES } from './Service';

/**
 * Ce qui touche au compte entier et traverse plusieurs domaines (suppression RGPD). Un domaine qui possède des données
 * non couvertes par la cascade de la base importe ce module et inscrit son étape dans le carnet
 * (`AccountErasureRegistryService.register`, depuis `onModuleInit`).
 */
@Module({
  imports: [DatabaseModule, UserModule],
  controllers: [...CONTROLLERS],
  providers: [...SERVICES],
  exports: [...SERVICES],
})
export class AccountModule {}

import { APP_GUARD } from '@nestjs/core';
import { JwtStrategy } from './JwtStrategy';
import { JwtAuthGuard } from './JwtAuthGuard';
import { RolesGuard } from './RolesGuard';

export const SECURITY = [JwtStrategy, JwtAuthGuard];

/**
 * Gardes appliquées à TOUTES les routes de l'application, dans cet ordre :
 *  1. authentification (jeton JWT valide), sauf routes `@Public()` ;
 *  2. rôles déclarés par `@Roles(...)`.
 * À enregistrer une seule fois, dans `AppModule`.
 */
export const GLOBAL_AUTH_GUARDS = [
  { provide: APP_GUARD, useClass: JwtAuthGuard },
  { provide: APP_GUARD, useClass: RolesGuard },
];

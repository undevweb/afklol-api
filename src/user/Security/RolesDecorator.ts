import { SetMetadata } from '@nestjs/common';

export const ROLES_KEY = 'roles';

/**
 * Réserve une route (ou toute une classe) aux utilisateurs qui ont au moins un de ces rôles.
 * Posé sur une méthode, il remplace ce qui est déclaré sur la classe.
 */
export const Roles = (...roles: string[]) => SetMetadata(ROLES_KEY, roles);

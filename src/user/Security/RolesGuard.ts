import { CanActivate, ExecutionContext, Injectable } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { ROLES_KEY } from './RolesDecorator';

/**
 * Vérifie les rôles déclarés par `@Roles(...)` sur la méthode ou, à défaut, sur la classe.
 * Sans `@Roles`, la route n'impose pas de rôle (le jeton reste exigé par `JwtAuthGuard`).
 * S'exécute après `JwtAuthGuard` : c'est lui qui renseigne `request.user`.
 */
@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const required = this.reflector.getAllAndOverride<string[] | undefined>(ROLES_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    if (!required?.length) {
      return true;
    }

    const { user } = context.switchToHttp().getRequest<{ user?: { roles?: string[] } }>();

    return !!user?.roles?.some((role) => required.includes(role));
  }
}

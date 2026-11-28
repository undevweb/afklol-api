import { ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { RolesEnum } from '../Enum/RolesEnum';
import { Roles } from './RolesDecorator';
import { RolesGuard } from './RolesGuard';

class OpenController {
  noRole() {}

  @Roles(RolesEnum.ADMIN)
  adminOnly() {}

  @Roles(RolesEnum.ADMIN, RolesEnum.VIP)
  adminOrVip() {}

  @Roles()
  emptyRoles() {}
}

@Roles(RolesEnum.ADMIN)
class AdminController {
  inheritsClassRoles() {}

  @Roles(RolesEnum.VIP)
  overridesClassRoles() {}
}

const guard = new RolesGuard(new Reflector());

function contextFor(controller: new () => object, handler: string, user?: { roles?: string[] }): ExecutionContext {
  const handlers = controller.prototype as Record<string, unknown>;

  return {
    getHandler: () => handlers[handler],
    getClass: () => controller,
    switchToHttp: () => ({ getRequest: () => ({ user }) }),
  } as unknown as ExecutionContext;
}

describe('RolesGuard', () => {
  it('laisse passer une route sans @Roles, connecté ou non (le jeton est l’affaire de JwtAuthGuard)', () => {
    expect(guard.canActivate(contextFor(OpenController, 'noRole', { roles: [] }))).toBe(true);
    expect(guard.canActivate(contextFor(OpenController, 'noRole'))).toBe(true);
  });

  it('laisse passer une route dont la liste de rôles est vide', () => {
    expect(guard.canActivate(contextFor(OpenController, 'emptyRoles', { roles: ['MEMBER'] }))).toBe(true);
  });

  it('accepte un utilisateur qui a le rôle exigé', () => {
    expect(guard.canActivate(contextFor(OpenController, 'adminOnly', { roles: [RolesEnum.ADMIN] }))).toBe(true);
  });

  it('accepte un utilisateur qui a au moins un des rôles exigés', () => {
    expect(
      guard.canActivate(contextFor(OpenController, 'adminOrVip', { roles: [RolesEnum.MEMBER, RolesEnum.VIP] })),
    ).toBe(true);
  });

  it('refuse un utilisateur qui n’a aucun des rôles exigés', () => {
    expect(
      guard.canActivate(contextFor(OpenController, 'adminOnly', { roles: [RolesEnum.MEMBER, RolesEnum.VIP] })),
    ).toBe(false);
    expect(guard.canActivate(contextFor(OpenController, 'adminOnly', { roles: [RolesEnum.GUEST] }))).toBe(false);
  });

  it('refuse quand il n’y a pas d’utilisateur ou pas de rôles', () => {
    expect(guard.canActivate(contextFor(OpenController, 'adminOnly'))).toBe(false);
    expect(guard.canActivate(contextFor(OpenController, 'adminOnly', {}))).toBe(false);
    expect(guard.canActivate(contextFor(OpenController, 'adminOnly', { roles: [] }))).toBe(false);
  });

  it('applique les rôles déclarés sur la classe', () => {
    expect(guard.canActivate(contextFor(AdminController, 'inheritsClassRoles', { roles: [RolesEnum.ADMIN] }))).toBe(
      true,
    );
    expect(guard.canActivate(contextFor(AdminController, 'inheritsClassRoles', { roles: [RolesEnum.VIP] }))).toBe(
      false,
    );
  });

  it('un @Roles sur la méthode remplace celui de la classe', () => {
    expect(guard.canActivate(contextFor(AdminController, 'overridesClassRoles', { roles: [RolesEnum.VIP] }))).toBe(
      true,
    );
    expect(guard.canActivate(contextFor(AdminController, 'overridesClassRoles', { roles: [RolesEnum.ADMIN] }))).toBe(
      false,
    );
  });
});

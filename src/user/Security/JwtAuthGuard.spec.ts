import { ExecutionContext, UnauthorizedException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { JwtAuthGuard } from './JwtAuthGuard';
import { Public } from './PublicDecorator';

class ProbeController {
  @Public()
  open() {}

  closed() {}
}

@Public()
class OpenClassController {
  anything() {}
}

/** Le parent est le garde `AuthGuard('jwt')` de Passport : c'est lui qui vérifie réellement le jeton. */
const passportGuard = Object.getPrototypeOf(JwtAuthGuard.prototype) as {
  canActivate: (context: ExecutionContext) => unknown;
};

function contextFor(controller: new () => object, handler: string): ExecutionContext {
  const handlers = controller.prototype as Record<string, unknown>;

  return {
    getHandler: () => handlers[handler],
    getClass: () => controller,
  } as unknown as ExecutionContext;
}

describe('JwtAuthGuard', () => {
  let guard: JwtAuthGuard;
  let passport: jest.SpyInstance;

  beforeEach(() => {
    guard = new JwtAuthGuard(new Reflector());
    passport = jest.spyOn(passportGuard, 'canActivate').mockReturnValue(true);
  });

  afterEach(() => {
    passport.mockRestore();
  });

  describe('canActivate', () => {
    it('laisse passer une route @Public() sans consulter Passport', () => {
      expect(guard.canActivate(contextFor(ProbeController, 'open'))).toBe(true);
      expect(passport).not.toHaveBeenCalled();
    });

    it('laisse passer toutes les routes d’une classe @Public()', () => {
      expect(guard.canActivate(contextFor(OpenClassController, 'anything'))).toBe(true);
      expect(passport).not.toHaveBeenCalled();
    });

    it('délègue à Passport pour toute autre route : l’authentification est la règle par défaut', () => {
      const context = contextFor(ProbeController, 'closed');

      void guard.canActivate(context);

      expect(passport).toHaveBeenCalledWith(context);
    });
  });

  describe('handleRequest', () => {
    /** Résultat de Passport : erreur technique, utilisateur authentifié, puis détail de l'échec éventuel. */
    const handle = (err: unknown, user: unknown, info?: unknown): unknown =>
      guard.handleRequest(err, user, info) as unknown;

    it('renvoie l’utilisateur authentifié', () => {
      const user = { id: 'u1' };

      expect(handle(null, user)).toBe(user);
    });

    it('signale un jeton expiré avec un message exploitable par le front', () => {
      expect(() => handle(null, false, { name: 'TokenExpiredError' })).toThrow(
        new UnauthorizedException('TOKEN_EXPIRED'),
      );
    });

    it('refuse un jeton invalide en reprenant le message de Passport', () => {
      const info = { name: 'JsonWebTokenError', message: 'invalid signature' };

      expect(() => handle(null, false, info)).toThrow(new UnauthorizedException('invalid signature'));
    });

    it('refuse l’absence de jeton', () => {
      expect(() => handle(null, false)).toThrow(UnauthorizedException);
    });

    it('relance telle quelle une erreur technique', () => {
      const failure = new Error('boom');

      expect(() => handle(failure, false)).toThrow(failure);
    });
  });
});

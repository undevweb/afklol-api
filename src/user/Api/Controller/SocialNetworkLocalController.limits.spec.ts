import { HttpException, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Request, Response } from 'express';
import { RateLimiterService } from '../../Service/RateLimiterService';
import { TokenService } from '../../Service/TokenService';
import { SocialNetworkLocalManager } from '../../Manager/SocialNetworkLocalManager';
import { WinstonLogger } from '../../../logger/winston-logger';
import { LOGIN_MAX_FAILURES, SocialNetworkLocalController } from './SocialNetworkLocalController';
import { GUEST_MAX_PER_IP, SocialNetworkGuestController } from './SocialNetworkGuestController';
import { SocialNetworkGuestManager } from '../../Manager/SocialNetworkGuestManager';

/** Les freins sur les routes publiques de connexion : essais de mots de passe, courriers, créations de compte. */
describe('SocialNetworkLocalController — limites', () => {
  const user = { id: 'player-1' };
  const res = {} as Response;
  let goodPassword: string;
  let manager: {
    login: jest.Mock;
    register: jest.Mock;
    forgotPassword: jest.Mock;
  };
  let tokens: { generateTokensRes: jest.Mock };
  let trustProxy: string | undefined;
  let controller: SocialNetworkLocalController;

  beforeEach(() => {
    goodPassword = 'le-bon-mot-de-passe';
    trustProxy = undefined;
    manager = {
      login: jest.fn((credentials: { password: string }) =>
        credentials.password === goodPassword ? Promise.resolve(user) : Promise.reject(new UnauthorizedException()),
      ),
      register: jest.fn(() => Promise.resolve(user)),
      forgotPassword: jest.fn(() => Promise.resolve()),
    };
    tokens = { generateTokensRes: jest.fn(() => Promise.resolve({ success: true })) };

    controller = new SocialNetworkLocalController(
      manager as unknown as SocialNetworkLocalManager,
      tokens as unknown as TokenService,
      new RateLimiterService(),
      { get: () => trustProxy } as unknown as ConfigService,
      {} as WinstonLogger,
    );
  });

  const login = (username: string, password: string) => controller.login(res, { username, password });
  const failMany = async (username: string, times: number) => {
    for (let i = 0; i < times; i += 1) {
      await expect(login(username, 'mauvais')).rejects.toBeInstanceOf(UnauthorizedException);
    }
  };

  describe('connexion', () => {
    it('bloque l’identifiant après trop d’échecs, même avec le bon mot de passe', async () => {
      await failMany('ada', LOGIN_MAX_FAILURES);

      const error = (await login('ada', goodPassword).catch((e: unknown) => e)) as unknown;

      expect(error).toBeInstanceOf(HttpException);
      expect((error as HttpException).getStatus()).toBe(429);
      // Le code dans `message`, comme tous les refus : le front le traduit.
      expect((error as HttpException).getResponse()).toMatchObject({ message: 'TOO_MANY_ATTEMPTS' });
      expect(manager.login).toHaveBeenCalledTimes(LOGIN_MAX_FAILURES); // le blocage n'a même pas essayé le mot de passe
    });

    it('ne bloque pas avant la limite, et une connexion réussie remet le compteur à zéro', async () => {
      await failMany('ada', LOGIN_MAX_FAILURES - 1);
      await expect(login('ada', goodPassword)).resolves.toBeDefined();

      await failMany('ada', LOGIN_MAX_FAILURES - 1);
      await expect(login('ada', goodPassword)).resolves.toBeDefined();
    });

    it('un identifiant bloqué n’empêche pas les autres de se connecter (majuscules et espaces ignorés)', async () => {
      await failMany('Ada', LOGIN_MAX_FAILURES);

      await expect(login(' ada ', goodPassword)).rejects.toMatchObject({ status: 429 });
      await expect(login('grace', goodPassword)).resolves.toBeDefined();
    });

    it('ne compte que les mots de passe refusés, pas les autres erreurs', async () => {
      manager.login.mockRejectedValue(new Error('base indisponible'));

      for (let i = 0; i < LOGIN_MAX_FAILURES + 2; i += 1) {
        await expect(login('ada', goodPassword)).rejects.toThrow('base indisponible');
      }
    });
  });

  describe('mot de passe oublié', () => {
    it('n’envoie qu’un courrier par adresse et par minute, en répondant pareil', async () => {
      const first = await controller.forgotPassword({ email: 'Ada@Example.org' });
      const second = await controller.forgotPassword({ email: 'ada@example.org ' });

      expect(first).toEqual({ success: true });
      expect(second).toEqual({ success: true });
      expect(manager.forgotPassword).toHaveBeenCalledTimes(1);
    });

    it('écrit à chaque adresse différente', async () => {
      await controller.forgotPassword({ email: 'a@example.org' });
      await controller.forgotPassword({ email: 'b@example.org' });

      expect(manager.forgotPassword).toHaveBeenCalledTimes(2);
    });
  });

  describe('inscription', () => {
    const register = (ip: string) =>
      controller.post({ ip } as Request, res, { username: 'ada', email: 'a@example.org', password: 'motdepasse' });

    it('ne limite rien tant que l’adresse IP n’est pas lisible (TRUST_PROXY absent)', async () => {
      for (let i = 0; i < 30; i += 1) {
        await expect(register('10.0.0.1')).resolves.toEqual({ success: true });
      }
    });

    it('limite par adresse IP quand TRUST_PROXY est posé', async () => {
      trustProxy = '1';

      for (let i = 0; i < 10; i += 1) {
        await expect(register('10.0.0.1')).resolves.toEqual({ success: true });
      }

      await expect(register('10.0.0.1')).rejects.toMatchObject({ status: 429 });
      await expect(register('10.0.0.2')).resolves.toEqual({ success: true });
    });
  });
});

describe('SocialNetworkGuestController — limites', () => {
  let trustProxy: string | undefined;
  let register: jest.Mock;
  let controller: SocialNetworkGuestController;

  beforeEach(() => {
    trustProxy = undefined;
    register = jest.fn(() => Promise.resolve({ id: 'guest-1' }));
    controller = new SocialNetworkGuestController(
      { register } as unknown as SocialNetworkGuestManager,
      { generateTokensRes: jest.fn(() => Promise.resolve({ success: true })) } as unknown as TokenService,
      new RateLimiterService(),
      { get: () => trustProxy } as unknown as ConfigService,
      {} as WinstonLogger,
    );
  });

  const guest = (ip: string) => controller.login({ ip } as Request, {} as Response);

  it('ne limite rien tant que l’adresse IP n’est pas lisible (TRUST_PROXY absent)', async () => {
    for (let i = 0; i < GUEST_MAX_PER_IP + 10; i += 1) {
      await expect(guest('10.0.0.1')).resolves.toBeDefined();
    }
  });

  it('limite les comptes invités par adresse IP quand TRUST_PROXY est posé', async () => {
    trustProxy = '1';

    for (let i = 0; i < GUEST_MAX_PER_IP; i += 1) {
      await expect(guest('10.0.0.1')).resolves.toBeDefined();
    }

    await expect(guest('10.0.0.1')).rejects.toMatchObject({ status: 429 });
    await expect(guest('10.0.0.2')).resolves.toBeDefined();
    expect(register).toHaveBeenCalledTimes(GUEST_MAX_PER_IP + 1);
  });
});

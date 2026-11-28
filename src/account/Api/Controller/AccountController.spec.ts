import { ConflictException, INestApplication, ValidationPipe } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { TokenService } from '../../../user/Service/TokenService';
import { AccountDeletionService } from '../../Service/AccountDeletionService';
import { AccountController } from './AccountController';

/** `DELETE /me` ne connaît que le joueur du jeton : ni l'adresse ni le corps ne peuvent désigner un autre compte. */
describe('AccountController (HTTP)', () => {
  let app: INestApplication;
  const calls: Array<[string, string | undefined]> = [];
  let cleared = 0;
  let failWith: Error | null = null;

  beforeAll(async () => {
    const deletion = {
      delete: (userId: string, password?: string) => {
        calls.push([userId, password]);

        return failWith ? Promise.reject(failWith) : Promise.resolve();
      },
    };
    const tokens = {
      clearCookies: () => {
        cleared += 1;
      },
    };
    const module = await Test.createTestingModule({
      controllers: [AccountController],
      providers: [
        { provide: AccountDeletionService, useValue: deletion },
        { provide: TokenService, useValue: tokens },
      ],
    }).compile();

    app = module.createNestApplication();
    app.useGlobalPipes(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true }));
    // Ce que fait `JwtAuthGuard` en vrai : le joueur du jeton arrive dans `request.user`.
    app.use((req: { user?: unknown }, _res: unknown, next: () => void) => {
      req.user = { id: 'joueur-du-jeton' };
      next();
    });
    await app.init();
  });

  afterAll(async () => {
    await app?.close();
  });

  beforeEach(() => {
    calls.length = 0;
    cleared = 0;
    failWith = null;
  });

  const server = () => app.getHttpServer() as Parameters<typeof request>[0];

  it('supprime le compte du jeton avec le mot de passe fourni, puis efface les cookies de session', async () => {
    const response = await request(server()).delete('/me').send({ password: 'secret' }).expect(200);

    expect(response.body).toEqual({ success: true });
    expect(calls).toEqual([['joueur-du-jeton', 'secret']]);
    expect(cleared).toBe(1);
  });

  it('accepte une demande sans corps (compte sans mot de passe)', async () => {
    await request(server()).delete('/me').expect(200);

    expect(calls).toEqual([['joueur-du-jeton', undefined]]);
  });

  it('refuse un corps qui désigne un autre compte : le joueur est celui du jeton', async () => {
    await request(server()).delete('/me').send({ userId: 'victime' }).expect(400);

    expect(calls).toEqual([]);
    expect(cleared).toBe(0);
  });

  it('laisse remonter le refus du service sans effacer la session (compte protégé)', async () => {
    failWith = new ConflictException('ADMIN_ACCOUNT_PROTECTED');

    const response = await request(server()).delete('/me').expect(409);

    expect(response.body).toMatchObject({ message: 'ADMIN_ACCOUNT_PROTECTED' });
    expect(cleared).toBe(0);
  });
});

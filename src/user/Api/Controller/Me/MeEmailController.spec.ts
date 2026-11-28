import { ConflictException, INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { EmailChangeService } from '../../../Service/EmailChangeService';
import { EmailVerificationService } from '../../../Service/EmailVerificationService';
import { MeEmailController } from './MeEmailController';

/** La route ne connaît que le joueur du jeton : ni corps ni adresse ne peuvent désigner un autre compte. */
describe('MeEmailController (HTTP)', () => {
  let app: INestApplication;
  const calls: string[] = [];
  let failWith: Error | null = null;
  const changes: Array<{ userId: string; email: string; password?: string }> = [];

  beforeAll(async () => {
    const service = {
      resend: (userId: string) => {
        calls.push(userId);

        return failWith ? Promise.reject(failWith) : Promise.resolve();
      },
    };
    const change = {
      change: (userId: string, email: string, password?: string) => {
        changes.push({ userId, email, password });

        return Promise.resolve({ email, emailVerified: false });
      },
    };
    const module = await Test.createTestingModule({
      controllers: [MeEmailController],
      providers: [
        { provide: EmailVerificationService, useValue: service },
        { provide: EmailChangeService, useValue: change },
      ],
    }).compile();

    app = module.createNestApplication();
    app.use((req: { user?: unknown }, _res: unknown, next: () => void) => {
      req.user = { id: 'player-du-jeton' };
      next();
    });
    await app.init();
  });

  afterAll(async () => {
    await app?.close();
  });

  beforeEach(() => {
    calls.length = 0;
    changes.length = 0;
    failWith = null;
  });

  const server = () => app.getHttpServer() as Parameters<typeof request>[0];

  it('POST /me/email/verification : renvoie le courrier du joueur du jeton, quel que soit le corps', async () => {
    const response = await request(server())
      .post('/me/email/verification')
      .send({ userId: 'victime', email: 'autre@example.com' })
      .expect(200);

    expect(response.body).toEqual({ success: true });
    expect(calls).toEqual(['player-du-jeton']);
  });

  it('PUT /me/email : change l’adresse du compte du jeton, jamais celle d’un identifiant du corps', async () => {
    const response = await request(server())
      .put('/me/email')
      .send({ email: 'nouvelle@example.com', currentPassword: 'secret-actuel', userId: 'victime' })
      .expect(200);

    expect(response.body).toEqual({ email: 'nouvelle@example.com', emailVerified: false });
    expect(changes).toEqual([{ userId: 'player-du-jeton', email: 'nouvelle@example.com', password: 'secret-actuel' }]);
  });

  it('laisse remonter les refus du service (adresse déjà confirmée)', async () => {
    failWith = new ConflictException('EMAIL_ALREADY_VERIFIED');

    const response = await request(server()).post('/me/email/verification').expect(409);

    expect(response.body).toMatchObject({ message: 'EMAIL_ALREADY_VERIFIED' });
  });
});

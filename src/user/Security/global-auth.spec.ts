import { Controller, Get, INestApplication, Post } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { JwtModule, JwtService } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import { Test } from '@nestjs/testing';
import cookieParser from 'cookie-parser';
import request from 'supertest';
import type { App } from 'supertest/types';
import { RolesEnum } from '../Enum/RolesEnum';
import { GLOBAL_AUTH_GUARDS, SECURITY } from './index';
import { Public } from './PublicDecorator';
import { Roles } from './RolesDecorator';

const SECRET = 'secret-de-test';

@Controller('probe')
class ProbeController {
  /** Aucune annotation : c'est le comportement par défaut de toute nouvelle route. */
  @Get('default')
  byDefault() {
    return { ok: true };
  }

  @Public()
  @Get('open')
  open() {
    return { ok: true };
  }

  @Roles(RolesEnum.ADMIN)
  @Post('admin')
  admin() {
    return { ok: true };
  }

  @Roles(RolesEnum.ADMIN, RolesEnum.VIP)
  @Post('staff')
  staff() {
    return { ok: true };
  }
}

@Roles(RolesEnum.ADMIN)
@Controller('closed')
class ClosedController {
  @Get()
  inherited() {
    return { ok: true };
  }

  @Roles(RolesEnum.VIP)
  @Get('vip')
  overridden() {
    return { ok: true };
  }
}

describe('Gardes globales (câblage HTTP réel)', () => {
  let app: INestApplication;
  let jwt: JwtService;

  const token = (roles: string[], options: { secret?: string; expiresIn?: number } = {}) =>
    jwt.sign(
      { sub: 'user-1', username: 'testeur', roles },
      { secret: options.secret ?? SECRET, expiresIn: options.expiresIn ?? 600 },
    );

  const bearer = (roles: string[]) => ({ Authorization: `Bearer ${token(roles)}` });

  const http = () => request(app.getHttpServer() as App);

  beforeAll(async () => {
    process.env.JWT_KEY_SECRET = SECRET;
    delete process.env.AUTHORIZATION;

    const module = await Test.createTestingModule({
      imports: [
        ConfigModule.forRoot({ isGlobal: true, ignoreEnvFile: true }),
        PassportModule.register({ defaultStrategy: 'jwt' }),
        JwtModule.register({ secret: SECRET }),
      ],
      controllers: [ProbeController, ClosedController],
      providers: [...SECURITY, ...GLOBAL_AUTH_GUARDS],
    }).compile();

    app = module.createNestApplication();
    app.use(cookieParser());
    await app.init();
    jwt = module.get(JwtService);
  });

  afterAll(async () => {
    await app.close();
  });

  describe('authentification par défaut', () => {
    it('refuse une route non annotée sans jeton', async () => {
      await http().get('/probe/default').expect(401);
    });

    it('accepte un jeton valide, quel que soit le rôle (invité compris)', async () => {
      for (const role of [RolesEnum.GUEST, RolesEnum.MEMBER, RolesEnum.VIP, RolesEnum.ADMIN]) {
        await http()
          .get('/probe/default')
          .set(bearer([role]))
          .expect(200);
      }
    });

    it('accepte le jeton transmis par le cookie accessToken (cas du navigateur)', async () => {
      await http()
        .get('/probe/default')
        .set('Cookie', `accessToken=${token([RolesEnum.MEMBER])}`)
        .expect(200);
    });

    it('refuse un jeton expiré en l’indiquant au front', async () => {
      const expired = token([RolesEnum.ADMIN], { expiresIn: -60 });

      const response = await http().get('/probe/default').set('Authorization', `Bearer ${expired}`).expect(401);

      expect((response.body as { message?: string }).message).toBe('TOKEN_EXPIRED');
    });

    it('refuse un jeton signé avec une autre clé', async () => {
      const forged = token([RolesEnum.ADMIN], { secret: 'autre-cle' });

      await http().get('/probe/default').set('Authorization', `Bearer ${forged}`).expect(401);
    });

    it('refuse un jeton illisible', async () => {
      await http().get('/probe/default').set('Authorization', 'Bearer n-importe-quoi').expect(401);
    });
  });

  describe('@Public()', () => {
    it('laisse passer sans jeton', async () => {
      await http().get('/probe/open').expect(200);
    });

    it('laisse aussi passer avec un jeton', async () => {
      await http()
        .get('/probe/open')
        .set(bearer([RolesEnum.MEMBER]))
        .expect(200);
    });
  });

  describe('@Roles()', () => {
    it('401 sans jeton, avant même de regarder les rôles', async () => {
      await http().post('/probe/admin').expect(401);
    });

    it('403 pour un compte connecté sans le bon rôle', async () => {
      for (const role of [RolesEnum.GUEST, RolesEnum.MEMBER, RolesEnum.VIP]) {
        await http()
          .post('/probe/admin')
          .set(bearer([role]))
          .expect(403);
      }
    });

    it('200 pour le rôle exigé', async () => {
      await http()
        .post('/probe/admin')
        .set(bearer([RolesEnum.ADMIN]))
        .expect(201);
    });

    it('accepte n’importe lequel des rôles listés', async () => {
      await http()
        .post('/probe/staff')
        .set(bearer([RolesEnum.VIP]))
        .expect(201);
      await http()
        .post('/probe/staff')
        .set(bearer([RolesEnum.ADMIN]))
        .expect(201);
      await http()
        .post('/probe/staff')
        .set(bearer([RolesEnum.MEMBER]))
        .expect(403);
    });

    it('accepte un compte qui cumule plusieurs rôles', async () => {
      await http()
        .post('/probe/admin')
        .set(bearer([RolesEnum.MEMBER, RolesEnum.ADMIN]))
        .expect(201);
    });

    it('applique le @Roles posé sur la classe', async () => {
      await http()
        .get('/closed')
        .set(bearer([RolesEnum.MEMBER]))
        .expect(403);
      await http()
        .get('/closed')
        .set(bearer([RolesEnum.ADMIN]))
        .expect(200);
    });

    it('le @Roles d’une méthode remplace celui de la classe', async () => {
      await http()
        .get('/closed/vip')
        .set(bearer([RolesEnum.VIP]))
        .expect(200);
      await http()
        .get('/closed/vip')
        .set(bearer([RolesEnum.ADMIN]))
        .expect(403);
    });
  });
});

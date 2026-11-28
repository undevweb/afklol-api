import { Injectable, Logger, OnApplicationBootstrap } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { SocialNetworkLocalManager } from '../Manager/SocialNetworkLocalManager';
import { UserManager } from '../Manager/UserManager';
import { RoleManager } from '../Manager/RoleManager';
import { RolesEnum } from '../Enum/RolesEnum';
import { UserAlreadyExistsError } from '../Exception/UserAlreadyExistsError';

interface SeedUser {
  username: string;
  role: RolesEnum;
}

/**
 * Comptes de test, un par rôle, pour basculer facilement de profil dans Postman
 * (collection Postman du projet). Mot de passe commun via SEED_USERS_PASSWORD.
 */
const SEED_USERS: SeedUser[] = [
  { username: 'seed-member', role: RolesEnum.MEMBER },
  { username: 'seed-vip', role: RolesEnum.VIP },
  { username: 'seed-admin', role: RolesEnum.ADMIN },
  { username: 'seed-guest', role: RolesEnum.GUEST },
];

@Injectable()
export class UserSeederService implements OnApplicationBootstrap {
  private readonly logger = new Logger(UserSeederService.name);

  constructor(
    private readonly configService: ConfigService,
    private readonly socialNetworkLocalManager: SocialNetworkLocalManager,
    private readonly userManager: UserManager,
    private readonly roleManager: RoleManager,
  ) {}

  async onApplicationBootstrap(): Promise<void> {
    // Opt-in strict : par défaut le seed NE tourne PAS. Il faut le demander explicitement
    // via SEED_TEST_USERS=true. Ne jamais mettre cette variable dans un .env de production.
    const seedEnabled = this.configService.get('SEED_TEST_USERS') === 'true';

    // Double vérification indépendante (ENVIRONMENT est la convention de ce projet,
    // NODE_ENV est celle utilisée ailleurs dans ce même code, ex. TokenService) :
    // même si SEED_TEST_USERS=true traîne par erreur dans un .env de prod, on refuse.
    const looksLikeProduction =
      this.configService.get('ENVIRONMENT') === 'production' || this.configService.get('NODE_ENV') === 'production';

    if (looksLikeProduction) {
      if (seedEnabled) {
        this.logger.error(
          'SEED_TEST_USERS=true est présent mais ENVIRONMENT/NODE_ENV indique la production — ' +
            'création des comptes de test refusée. Retire SEED_TEST_USERS de cette configuration.',
        );
      }
      return;
    }

    const seedPassword = this.configService.get('SEED_USERS_PASSWORD') ?? '';

    if (!seedEnabled || !seedPassword) {
      return;
    }

    for (const seedUser of SEED_USERS) {
      await this.seedOne(seedUser, seedPassword);
    }
  }

  private async seedOne(seedUser: SeedUser, password: string): Promise<void> {
    let user;
    try {
      user = await this.socialNetworkLocalManager.register({
        username: seedUser.username,
        password,
        email: `${seedUser.username}@seed.test`,
      });
    } catch (error) {
      if (error instanceof UserAlreadyExistsError) {
        return;
      }
      this.logger.warn(`Échec du seed de "${seedUser.username}": ${(error as Error).message}`);
      return;
    }

    if (seedUser.role === RolesEnum.MEMBER) {
      // déjà le rôle par défaut assigné par register()
      this.logger.log(`Utilisateur de test créé : "${seedUser.username}" (MEMBER)`);
      return;
    }

    const role = await this.roleManager.findByLabel(seedUser.role);
    if (!role) {
      this.logger.warn(
        `Rôle "${seedUser.role}" introuvable en base — impossible de l'attacher à "${seedUser.username}"`,
      );
      return;
    }

    await this.userManager.update(user.id!, { roles: [role] });
    this.logger.log(`Utilisateur de test créé : "${seedUser.username}" (${seedUser.role})`);
  }
}

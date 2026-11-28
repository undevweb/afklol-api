import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { SocialNetworkLocalRepository } from '../Database/Repository/SocialNetworkLocalRepository';
import { RoleRepository } from '../Database/Repository/RoleRepository';
import { UserRepository } from '../Database/Repository/UserRepository';
import { UserEntity } from '../Database/Entity/UserEntity';
import { RolesEnum } from '../Enum/RolesEnum';
import { EncrDecrService } from './EncrDecrService';

/** bcrypt ne lit que les 72 premiers octets : au-delà, deux mots de passe différents seraient pris pour le même. */
export const PASSWORD_MIN_LENGTH = 8;
export const PASSWORD_MAX_BYTES = 72;

export interface AdminAccountSummary {
  id: string;
  username: string;
  email: string | null;
  emailVerified: boolean;
  roles: string[];
  /** Les modes de connexion du compte : `local` (mot de passe), `discord`... */
  providers: string[];
}

/**
 * Les opérations d'administration des comptes, appelées par la commande `admin` (`src/cli/admin.ts`, lancée sur le
 * serveur) et par les contrôleurs `users`. Elles ne passent par aucune route publique : le premier administrateur se
 * crée depuis le terminal, sans mot de passe dans un `.env` ni code secret dans une adresse.
 *
 * Un compte se désigne par son nom de connexion (mot de passe), son e-mail (s'il est unique) ou
 * `<fournisseur>:<identifiant>` (par exemple `discord:123456789012345678`, l'identifiant Discord d'un compte qui
 * s'est déjà connecté).
 */
@Injectable()
export class AdminAccountService {
  constructor(
    private readonly userRepository: UserRepository,
    private readonly roleRepository: RoleRepository,
    private readonly localRepository: SocialNetworkLocalRepository,
    private readonly encrDecrService: EncrDecrService,
  ) {}

  /** Crée un compte à mot de passe administrateur d'emblée. L'e-mail est une simple information : rien n'est envoyé. */
  async create(username: string, password: string, email?: string): Promise<AdminAccountSummary> {
    const name = username?.trim();

    if (!name) {
      throw new BadRequestException('USERNAME_REQUIRED');
    }

    this.assertPasswordAcceptable(password);

    if (await this.localRepository.findUserByUsername(name)) {
      throw new ConflictException('USERNAME_TAKEN');
    }

    const roleAdmin = await this.roleRepository.findOneBy({ label: RolesEnum.ADMIN });

    if (!roleAdmin) {
      throw new Error('ROLE_ADMIN_MISSING: lancer les migrations (voir docs/migrations/AddBaseRoles.example.ts)');
    }

    const user = await this.userRepository.save({
      displayName: name,
      email: email?.trim() || undefined,
      emailVerified: false,
      roles: [roleAdmin],
    });

    await this.localRepository.save(
      this.localRepository.createEntity({
        providerId: name,
        username: name,
        password: await this.encrDecrService.useBcryptHash(password),
        user,
      }),
    );

    return this.summarize(await this.requireById(user.id!));
  }

  /** Donne le rôle ADMIN à un compte existant, sans toucher à ses autres rôles. */
  async promote(identifier: string): Promise<AdminAccountSummary> {
    const user = await this.find(identifier);
    const roleAdmin = await this.roleRepository.findOneBy({ label: RolesEnum.ADMIN });

    if (!roleAdmin) {
      throw new Error('ROLE_ADMIN_MISSING: lancer les migrations (voir docs/migrations/AddBaseRoles.example.ts)');
    }

    if (!this.isAdmin(user)) {
      await this.userRepository.save({ ...user, roles: [...(user.roles ?? []), roleAdmin] });
    }

    return this.summarize(await this.requireById(user.id!));
  }

  /** Retire le rôle ADMIN (le compte redevient MEMBER s'il n'a plus de rôle). Refusé pour le dernier administrateur. */
  async demote(identifier: string): Promise<AdminAccountSummary> {
    const user = await this.find(identifier);

    if (this.isAdmin(user)) {
      await this.ensureNotLastAdmin(user.id!);

      let roles = (user.roles ?? []).filter((role) => role.label !== RolesEnum.ADMIN);

      if (roles.length === 0) {
        const roleDefault = await this.roleRepository.findOneBy({ label: RolesEnum.MEMBER });
        roles = roleDefault ? [roleDefault] : [];
      }

      await this.userRepository.save({ ...user, roles });
    }

    return this.summarize(await this.requireById(user.id!));
  }

  /**
   * Définit le mot de passe d'un compte. Un compte qui n'avait que Discord (ou un autre fournisseur) reçoit ainsi sa
   * connexion par mot de passe, avec son pseudo comme nom de connexion.
   */
  async setPassword(identifier: string, password: string): Promise<AdminAccountSummary> {
    this.assertPasswordAcceptable(password);

    const user = await this.find(identifier);
    const hash = await this.encrDecrService.useBcryptHash(password);
    const local = await this.localRepository.findByUserId(user.id!);

    if (local) {
      local.password = hash;
      await this.localRepository.save(local);
    } else {
      const loginName = user.displayName!;

      if (await this.localRepository.findUserByUsername(loginName)) {
        throw new ConflictException('USERNAME_TAKEN');
      }

      await this.localRepository.save(
        this.localRepository.createEntity({ providerId: loginName, username: loginName, password: hash, user }),
      );
    }

    return this.summarize(await this.requireById(user.id!));
  }

  async listAdmins(): Promise<AdminAccountSummary[]> {
    return (await this.userRepository.findWithRole(RolesEnum.ADMIN)).map((user) => this.summarize(user));
  }

  /** Refuse de retirer ou de supprimer le dernier administrateur : plus personne ne pourrait gérer les comptes. */
  async ensureNotLastAdmin(userId: string): Promise<void> {
    const user = await this.userRepository.findOneBy({ id: userId });

    if (user && this.isAdmin(user) && (await this.userRepository.countWithRole(RolesEnum.ADMIN)) <= 1) {
      throw new ConflictException('LAST_ADMIN');
    }
  }

  async find(identifier: string): Promise<UserEntity> {
    const value = identifier?.trim();

    if (!value) {
      throw new BadRequestException('ACCOUNT_REQUIRED');
    }

    // `<fournisseur>:<identifiant>`, essayé avant le nom de connexion.
    const provider = /^([a-z]+):(.+)$/.exec(value);

    if (provider) {
      const bySocial = await this.userRepository.findBySocialNetwork(provider[1], provider[2]);

      if (bySocial?.id) {
        return await this.requireById(bySocial.id);
      }
    }

    const byLogin = await this.localRepository.findUserByUsername(value);

    if (byLogin?.user?.id) {
      return await this.requireById(byLogin.user.id);
    }

    if (value.includes('@')) {
      const byEmail = await this.userRepository.findAllByEmail(value);

      if (byEmail.length > 1) {
        throw new ConflictException('EMAIL_AMBIGUOUS');
      }

      if (byEmail.length === 1) {
        return await this.requireById(byEmail[0].id!);
      }
    }

    throw new NotFoundException('ACCOUNT_NOT_FOUND');
  }

  private async requireById(id: string): Promise<UserEntity> {
    const user = await this.userRepository.findWithSocialNetworks(id);

    if (!user) {
      throw new NotFoundException('ACCOUNT_NOT_FOUND');
    }

    return user;
  }

  private isAdmin(user: UserEntity): boolean {
    return (user.roles ?? []).some((role) => role.label === RolesEnum.ADMIN);
  }

  private assertPasswordAcceptable(password: string): void {
    if (typeof password !== 'string' || password.length < PASSWORD_MIN_LENGTH) {
      throw new BadRequestException(`PASSWORD_TOO_SHORT (${PASSWORD_MIN_LENGTH} caractères au moins)`);
    }

    if (Buffer.byteLength(password) > PASSWORD_MAX_BYTES) {
      throw new BadRequestException(`PASSWORD_TOO_LONG (${PASSWORD_MAX_BYTES} octets au plus)`);
    }
  }

  private summarize(user: UserEntity): AdminAccountSummary {
    return {
      id: user.id!,
      username: user.displayName ?? user.username ?? '',
      email: user.email ?? null,
      emailVerified: !!user.emailVerified,
      roles: (user.roles ?? []).map((role) => role.label ?? ''),
      providers: [...new Set((user.socialNetworks ?? []).map((social) => social.provider ?? ''))].filter(Boolean),
    };
  }
}

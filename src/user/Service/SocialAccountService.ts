import { BadRequestException, ConflictException, Injectable, Logger } from '@nestjs/common';
import { ItemNotFoundException } from '../../app/Api/Exception/ItemNotFoundException';
import { SessionRevocationService } from './SessionRevocationService';
import { RoleRepository } from '../Database/Repository/RoleRepository';
import { SocialNetworkLocalRepository } from '../Database/Repository/SocialNetworkLocalRepository';
import { SocialNetworkRepository } from '../Database/Repository/SocialNetworkRepository';
import { UserRepository } from '../Database/Repository/UserRepository';
import { UserEntity } from '../Database/Entity/UserEntity';
import { RolesEnum } from '../Enum/RolesEnum';
import { EmailCandidate, normalizeEmail } from '../Function/socialLoginDecision';

/** Les fournisseurs qu'un joueur peut lier ou délier lui-même (le compte local et l'invité n'en font pas partie). */
export const LINKABLE_PROVIDERS = ['google', 'discord', 'facebook', 'twitter'];

/** Ce qu'un fournisseur dit de la personne qui se connecte, et dont dépend le rapprochement des comptes. */
export interface ProviderProfile {
  email?: string | null;
  emailVerified?: boolean;
}

/**
 * Les règles de rapprochement des comptes : relier un compte Google (ou autre fournisseur) à un compte existant, de la
 * connexion ou depuis le profil, et le délier. Les protections qui comptent :
 *
 * - on ne rapproche par l'adresse e-mail que si le fournisseur la certifie (voir `decideSocialLogin`) ;
 * - un compte dont l'adresse n'a jamais été confirmée perd ses accès locaux quand le vrai titulaire de l'adresse arrive
 *   par un fournisseur : celui qui l'avait créé ne peut plus s'en servir (mot de passe, sessions, liens de
 *   réinitialisation) ;
 * - un joueur garde toujours au moins une façon de se connecter ;
 * - rien du fournisseur n'est gardé au-delà de l'identifiant qui sert à le reconnaître.
 */
@Injectable()
export class SocialAccountService {
  private readonly logger = new Logger(SocialAccountService.name);

  constructor(
    private readonly userRepository: UserRepository,
    private readonly socialNetworkRepository: SocialNetworkRepository,
    private readonly socialNetworkLocalRepository: SocialNetworkLocalRepository,
    private readonly sessions: SessionRevocationService,
    private readonly roleRepository: RoleRepository,
  ) {}

  /** Les comptes qui portent cette adresse, avec ce qu'il faut pour décider (voir `decideSocialLogin`). */
  async candidatesForEmail(provider: string, email: string | null | undefined): Promise<EmailCandidate[]> {
    const normalized = normalizeEmail(email);

    if (!normalized) {
      return [];
    }

    const users = await this.userRepository.findAllByEmail(normalized);

    return users.map((user) => ({
      userId: user.id!,
      emailVerified: !!user.emailVerified,
      hasProvider: (user.socialNetworks ?? []).some((network) => network.provider === provider),
    }));
  }

  /**
   * Reprend la main sur un compte dont l'adresse n'avait jamais été confirmée : l'adresse l'est désormais (le
   * fournisseur l'a certifiée), le mot de passe local est coupé (il se redéfinit par « mot de passe oublié », par
   * e-mail), les demandes de réinitialisation et les sessions en cours sont annulées.
   */
  async takeOverUnverified(userId: string): Promise<void> {
    const user = await this.userRepository.findOneBy({ id: userId });

    if (!user) {
      throw new ItemNotFoundException();
    }

    await this.userRepository.save({
      ...user,
      emailVerified: true,
      emailVerificationToken: null,
      passwordResetToken: null,
      passwordResetTokenExpiresAt: null,
    });

    await this.socialNetworkLocalRepository.clearPassword(userId);

    await this.sessions.revokeAll(userId);
    this.logger.warn(`Compte ${userId} repris par le titulaire certifié de son adresse e-mail (accès locaux coupés)`);
  }

  /** Lier est impossible quand ce compte du fournisseur est déjà à quelqu'un, ou que le joueur en a déjà un. */
  async assertLinkable(userId: string, provider: string, providerId: string): Promise<void> {
    if (!LINKABLE_PROVIDERS.includes(provider)) {
      throw new BadRequestException('PROVIDER_NOT_LINKABLE');
    }

    const owner = await this.userRepository.findBySocialNetwork(provider, providerId);

    if (owner && owner.id !== userId) {
      throw new ConflictException('SOCIAL_ACCOUNT_TAKEN');
    }

    if (owner || (await this.socialNetworkRepository.findOneBy({ userId, provider }))) {
      throw new ConflictException('PROVIDER_ALREADY_LINKED');
    }
  }

  /**
   * Après un lien demandé par le joueur lui-même : l'adresse du compte est confirmée si le fournisseur certifie la
   * même ; un invité devient un vrai membre (il garde sa progression) et reçoit l'adresse du fournisseur si elle est
   * certifiée et libre. Rien d'autre n'est repris du fournisseur. Renvoie le joueur à jour, pour renouveler ses jetons.
   */
  async completeExplicitLink(userId: string, profile: ProviderProfile): Promise<UserEntity> {
    const user = await this.userRepository.findOneBy({ id: userId });

    if (!user) {
      throw new ItemNotFoundException();
    }

    const providerEmail = profile.emailVerified ? normalizeEmail(profile.email) : null;
    const isGuest = (user.roles ?? []).some((role) => role.label === RolesEnum.GUEST);
    const changes: Partial<UserEntity> = {};

    if (providerEmail && normalizeEmail(user.email) === providerEmail && !user.emailVerified) {
      changes.emailVerified = true;
      changes.emailVerificationToken = null;
    }

    if (isGuest) {
      const member = await this.roleRepository.getDefaultRole();

      changes.roles = member ? [member] : [];

      if (providerEmail && !user.email && (await this.userRepository.findAllByEmail(providerEmail)).length === 0) {
        changes.email = providerEmail;
        changes.emailVerified = true;
      }
    }

    if (Object.keys(changes).length === 0) {
      return user;
    }

    return this.userRepository.save({ ...user, ...changes });
  }

  /** Délie un fournisseur, à condition qu'il reste une autre façon de se connecter. */
  async unlink(userId: string, provider: string): Promise<void> {
    if (!LINKABLE_PROVIDERS.includes(provider)) {
      throw new BadRequestException('PROVIDER_NOT_LINKABLE');
    }

    const networks = await this.socialNetworkRepository.findOfUser(userId);
    const target = networks.find((network) => network.provider === provider);

    if (!target) {
      throw new ItemNotFoundException();
    }

    // L'invité n'est pas une façon de se reconnecter : il ne compte pas.
    const others = networks.filter((network) => network !== target && network.provider !== 'guest');

    if (others.length === 0) {
      throw new ConflictException('LAST_LOGIN_METHOD');
    }

    await this.socialNetworkRepository.delete(target.id!);
  }
}

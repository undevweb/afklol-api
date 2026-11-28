import { ConflictException, OnModuleInit, ServiceUnavailableException } from '@nestjs/common';
import { AppManager } from '../../app/Manager/AppManager';
import { SocialNetworkInterface } from '../Interface/SocialNetworkInterface';
import { UserInterface } from '../Interface/UserInterface';
import type { SocialNetworkApiServiceInterface } from '../Interface/SocialNetworkApiServiceInterface';
import { ConfigService } from '@nestjs/config';
import { AbstractSocialNetworkRepository } from '../Database/Repository/AbstractSocialNetworkRepository';
import { ItemNotFoundException } from '../../app/Api/Exception/ItemNotFoundException';
import { RoleRepository } from '../Database/Repository/RoleRepository';
import { UserRepository } from '../Database/Repository/UserRepository';
import { RoleInterface } from '../Interface/RoleInterface';
import { SocialNetworkEntity } from '../Database/Entity/SocialNetworkEntity';
import { decideSocialLogin } from '../Function/socialLoginDecision';
import { SocialAccountService } from '../Service/SocialAccountService';
import { SocialProviderHandler, SocialProviderRegistryService } from '../Service/SocialProviderRegistryService';

/** Qui est connecté, et si cette connexion vient de le rattacher à un compte qu'il avait déjà. */
export interface SocialConnectResult {
  user: UserInterface;
  /** Le compte du fournisseur vient d'être lié à un compte existant (même adresse e-mail certifiée). */
  linkedExisting: boolean;
}

export abstract class AbstractSocialNetworkManager<T extends SocialNetworkInterface>
  extends AppManager<T>
  implements SocialProviderHandler, OnModuleInit
{
  /** Nom du fournisseur dans les adresses et en base (« google », « discord »...). */
  provider: string = '';

  protected constructor(
    protected readonly config: ConfigService,
    protected readonly socialApiService: SocialNetworkApiServiceInterface<T>,
    protected readonly repository: AbstractSocialNetworkRepository<T>,
    protected readonly roleRepository: RoleRepository,
    protected readonly userRepository: UserRepository,
    protected readonly accounts: SocialAccountService,
    protected readonly registry: SocialProviderRegistryService,
  ) {
    super();
  }

  /** Au démarrage, le fournisseur s'inscrit au carnet : les routes génériques le trouvent par son nom. */
  onModuleInit(): void {
    this.registry.register(this);
  }

  /** Les identifiants de l'application chez le fournisseur sont-ils renseignés sur ce serveur ? */
  isConfigured(): boolean {
    const prefix = this.provider.toUpperCase();

    return ['CLIENT_ID', 'CLIENT_SECRET', 'REDIRECT_URI'].every((key) => !!this.config.get<string>(`${prefix}_${key}`));
  }

  /**
   * Connexion par le fournisseur. Un compte déjà lié est retrouvé ; sinon, si le fournisseur certifie une adresse
   * e-mail que porte un compte existant, ce compte est lié (voir `decideSocialLogin` et `SocialAccountService` pour
   * les règles et leurs protections) ; sinon un compte est créé.
   */
  async connect(code: string, codeVerifier?: string): Promise<SocialConnectResult> {
    const me = await this.fetchProfile(code, codeVerifier);

    const existing = await this.userRepository.findBySocialNetwork(this.provider, me.providerId!);

    if (existing) {
      return { user: existing, linkedExisting: false };
    }

    const decision = decideSocialLogin({
      providerEmail: me.email,
      providerEmailVerified: me.emailVerified === true,
      candidates: await this.accounts.candidatesForEmail(this.provider, me.email),
    });

    if (decision.action === 'ambiguous') {
      throw new ConflictException('SOCIAL_LINK_AMBIGUOUS');
    }

    if (decision.action === 'link') {
      // Couper les accès du créateur éventuel d'un compte non confirmé avant que le fournisseur n'y soit lié.
      if (decision.takeOverUnverified) {
        await this.accounts.takeOverUnverified(decision.userId);
      }

      await this.attach(decision.userId, me.providerId!);
      const user = await this.userRepository.findOneBy({ id: decision.userId });

      if (!user) {
        throw new ItemNotFoundException();
      }

      return { user, linkedExisting: true };
    }

    return { user: await this.createUser(me, decision.storeEmail), linkedExisting: false };
  }

  /**
   * Lie ce compte du fournisseur au joueur connecté (depuis son profil). Refusé si ce compte du fournisseur est déjà à
   * quelqu'un d'autre, ou si le joueur en a déjà un. Renvoie le joueur à jour.
   */
  async link(userId: string, code: string, codeVerifier?: string): Promise<UserInterface> {
    const me = await this.fetchProfile(code, codeVerifier);

    await this.accounts.assertLinkable(userId, this.provider, me.providerId!);
    await this.attach(userId, me.providerId!);

    return this.accounts.completeExplicitLink(userId, me);
  }

  getSocialEnv() {
    const prefix = this.provider.toUpperCase();

    return {
      clientId: this.config.getOrThrow<string>(`${prefix}_CLIENT_ID`),
      clientSecret: this.config.getOrThrow<string>(`${prefix}_CLIENT_SECRET`),
      redirectUri: this.config.getOrThrow<string>(`${prefix}_REDIRECT_URI`),
    };
  }

  async createUser(socialNetwork: T, storeEmail: boolean): Promise<UserInterface> {
    // DEFAULT ROLE
    const roleDefault = await this.roleRepository.getDefaultRole();
    const roles: RoleInterface[] = [];
    if (roleDefault) {
      roles.push(roleDefault);
    }

    // SAVE USER : l'adresse n'est gardée que si le fournisseur la certifie.
    const userFromSocialNetwork = this.socialNetworkToUser(socialNetwork);
    const userEntity = await this.userRepository.save({
      ...userFromSocialNetwork,
      email: storeEmail ? userFromSocialNetwork.email : undefined,
      emailVerified: storeEmail,
      roles,
    });

    if (!userEntity.id) {
      throw new Error('User must be persisted before linking social network');
    }

    await this.attach(userEntity.id, socialNetwork.providerId!);

    userEntity.roles = roles;
    return userEntity;
  }

  /** Ce que le fournisseur dit de celui qui vient de s'authentifier. */
  protected async fetchProfile(code: string, codeVerifier?: string): Promise<T> {
    if (!this.isConfigured()) {
      // Pas (encore) paramétré sur ce serveur : on le dit clairement plutôt que d'échouer plus loin.
      throw new ServiceUnavailableException('SOCIAL_PROVIDER_NOT_CONFIGURED');
    }

    const socialEnv = this.getSocialEnv();

    const accessRes = await this.socialApiService.connect(
      socialEnv.clientId,
      socialEnv.clientSecret,
      socialEnv.redirectUri,
      code,
      codeVerifier,
    );

    const me = await this.socialApiService.me(accessRes);

    if (!me.providerId) {
      throw new ItemNotFoundException('User not found on api->me because providerId is undefined');
    }

    return me;
  }

  /**
   * Enregistre le lien entre le joueur et son compte chez le fournisseur : l'identifiant qui sert à le reconnaître, et
   * rien d'autre (ni jeton d'accès, ni adresse, ni nom, ni photo : ils ne servent plus une fois la connexion faite).
   */
  protected async attach(userId: string, providerId: string): Promise<void> {
    await this.repository.save(this.repository.createEntity({ providerId, userId } as never));
  }

  /** Chaque fournisseur (Google...) dit comment ses données de connexion deviennent un utilisateur. */
  protected abstract socialNetworkToUser(socialNetwork: SocialNetworkEntity): UserInterface;
}

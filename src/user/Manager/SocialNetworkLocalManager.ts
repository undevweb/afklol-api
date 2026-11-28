import { BadRequestException, Injectable, Logger, UnauthorizedException } from '@nestjs/common';
import { randomBytes } from 'crypto';
import { SocialNetworkLocalRepository } from '../Database/Repository/SocialNetworkLocalRepository';
import { SocialNetworkLocalInterface } from '../Interface/SocialNetworkLocalInterface';
import { UserAlreadyExistsError } from '../Exception/UserAlreadyExistsError';
import { RoleRepository } from '../Database/Repository/RoleRepository';
import { UserRepository } from '../Database/Repository/UserRepository';
import { RoleInterface } from '../Interface/RoleInterface';
import { EncrDecrService } from '../Service/EncrDecrService';
import { MailService } from '../Service/MailService';
import { UserInterface } from '../Interface/UserInterface';
import { SessionRevocationService } from '../Service/SessionRevocationService';

@Injectable()
export class SocialNetworkLocalManager {
  private readonly logger = new Logger(SocialNetworkLocalManager.name);

  constructor(
    protected repository: SocialNetworkLocalRepository,
    protected roleRepository: RoleRepository,
    protected userRepository: UserRepository,
    protected encrDecrService: EncrDecrService,
    protected mailService: MailService,
    protected sessions: SessionRevocationService,
  ) {}

  async login(credentials: Pick<SocialNetworkLocalInterface, 'username' | 'password'>) {
    if (!credentials.username || !credentials.password) {
      throw new UnauthorizedException();
    }

    const socialNetworkLocalEntity = await this.repository.findUserByUsername(credentials.username);

    if (
      socialNetworkLocalEntity &&
      socialNetworkLocalEntity.user &&
      socialNetworkLocalEntity.password &&
      (await this.encrDecrService.useBcryptCompare(credentials.password, socialNetworkLocalEntity.password))
    ) {
      return socialNetworkLocalEntity.user;
    }
    throw new UnauthorizedException();
  }

  async register(socialLocal: SocialNetworkLocalInterface): Promise<UserInterface> {
    if (!socialLocal.username || !socialLocal.password) {
      throw new BadRequestException();
    }

    const existing = await this.repository.findUserByUsername(socialLocal.username);

    if (existing) {
      throw new UserAlreadyExistsError();
    }

    // DEFAULT ROLE
    const roleDefault = await this.roleRepository.getDefaultRole();
    const roles: RoleInterface[] = [];
    if (roleDefault) {
      roles.push(roleDefault);
    }

    // EMAIL VERIFICATION
    const emailVerificationToken = socialLocal.email ? randomBytes(32).toString('hex') : null;

    // SAVE USER
    const userEntity = await this.userRepository.save({
      displayName: socialLocal.username,
      email: socialLocal.email,
      emailVerificationToken,
      roles,
    });

    // SOCIAL_NETWORK_LOCAL
    socialLocal.password = await this.encrDecrService.useBcryptHash(socialLocal.password);
    const entity = await this.repository.createEntity({
      ...socialLocal,
      providerId: socialLocal.username,
      user: userEntity,
    });

    await this.repository.save(entity);

    if (socialLocal.email && emailVerificationToken) {
      try {
        await this.mailService.sendConfirmationEmail(
          socialLocal.email,
          userEntity.displayName!,
          emailVerificationToken,
        );
      } catch (error) {
        this.logger.error(`Echec envoi email de confirmation a ${socialLocal.email}`, error);
      }
    }

    return userEntity;
  }

  async forgotPassword(email: string): Promise<void> {
    const user = await this.userRepository.findByEmail(email);

    if (!user) {
      // Ne rien révéler si l'email n'existe pas (éviter l'énumération de comptes)
      return;
    }

    const passwordResetToken = randomBytes(32).toString('hex');
    const passwordResetTokenExpiresAt = new Date(Date.now() + 60 * 60 * 1000); // 1h

    await this.userRepository.save({
      ...user,
      passwordResetToken,
      passwordResetTokenExpiresAt,
    });

    try {
      await this.mailService.sendPasswordResetEmail(email, user.displayName!, passwordResetToken);
    } catch (error) {
      this.logger.error(`Echec envoi email de reinitialisation a ${email}`, error);
    }
  }

  async resetPassword(token: string, newPassword: string): Promise<boolean> {
    const user = await this.userRepository.findByPasswordResetToken(token);

    if (!user || !user.passwordResetTokenExpiresAt || user.passwordResetTokenExpiresAt < new Date()) {
      return false;
    }

    const socialNetworkLocal = await this.repository.findByUserId(user.id!);

    if (!socialNetworkLocal) {
      return false;
    }

    socialNetworkLocal.password = await this.encrDecrService.useBcryptHash(newPassword);
    await this.repository.save(socialNetworkLocal);

    await this.userRepository.save({
      ...user,
      passwordResetToken: null,
      passwordResetTokenExpiresAt: null,
    });

    // Nouveau mot de passe, sessions fermées : quelqu'un qui en avait volé une la perd (au plus tard quand son jeton
    // d'accès expire, dans quinze minutes). Le titulaire se reconnecte avec son nouveau mot de passe.
    await this.sessions.revokeAll(user.id!);

    return true;
  }

  async confirmEmail(token: string): Promise<boolean> {
    const user = await this.userRepository.findByEmailVerificationToken(token);

    if (!user) {
      return false;
    }

    await this.userRepository.save({
      ...user,
      emailVerified: true,
      emailVerificationToken: null,
    });

    return true;
  }
}

import { BadRequestException, ConflictException, Injectable, Logger, NotFoundException } from '@nestjs/common';
import { randomBytes } from 'crypto';
import { UserRepository } from '../Database/Repository/UserRepository';
import { PasswordCheckService } from './PasswordCheckService';
import { MailService } from './MailService';

export interface EmailChangeResult {
  email: string;
  emailVerified: boolean;
}

/**
 * Changer l'adresse e-mail de son propre compte (le champ « e-mail » du profil).
 *
 * - La nouvelle adresse n'est **jamais** tenue pour confirmée : `emailVerified` repasse à `false` et un jeton neuf est
 *   créé. Tant qu'elle n'est pas confirmée, un fournisseur (Google...) qui certifie la même adresse reprend le compte
 *   (`takeOverUnverified`, voir `decideSocialLogin`) : on ne peut pas squatter l'adresse de quelqu'un d'autre.
 * - Le courrier de confirmation est envoyé au mieux : s'il ne part pas (pas de SMTP en local ou en staging),
 *   l'adresse est quand même enregistrée, l'envoi pourra être redemandé (`POST /me/email/verification`).
 * - Un compte avec mot de passe doit le redonner : un jeton volé ne doit pas suffire à rediriger les courriers de
 *   « mot de passe oublié » vers une adresse de l'attaquant.
 * - Une adresse déjà **confirmée** sur un autre compte est refusée (409).
 */
@Injectable()
export class EmailChangeService {
  private readonly logger = new Logger(EmailChangeService.name);

  constructor(
    private readonly userRepository: UserRepository,
    private readonly passwordCheck: PasswordCheckService,
    private readonly mailService: MailService,
  ) {}

  async change(userId: string, rawEmail: string, currentPassword?: string): Promise<EmailChangeResult> {
    const user = await this.userRepository.findOneBy({ id: userId });

    if (!user) {
      throw new NotFoundException();
    }

    const email = (rawEmail ?? '').trim();

    if (!email) {
      throw new BadRequestException('EMAIL_REQUIRED');
    }

    if ((user.email ?? '').toLowerCase() === email.toLowerCase()) {
      return { email: user.email!, emailVerified: !!user.emailVerified };
    }

    await this.passwordCheck.assertCurrentPassword(userId, currentPassword);

    const holders = await this.userRepository.findAllByEmail(email);

    if (holders.some((holder) => holder.id !== userId && holder.emailVerified)) {
      throw new ConflictException('EMAIL_ALREADY_USED');
    }

    const emailVerificationToken = randomBytes(32).toString('hex');

    await this.userRepository.save({ ...user, email, emailVerified: false, emailVerificationToken });

    try {
      await this.mailService.sendConfirmationEmail(email, user.displayName ?? '', emailVerificationToken);
    } catch (error) {
      this.logger.warn(`Courrier de confirmation non envoyé (compte ${userId}) : ${(error as Error).message}`);
    }

    return { email, emailVerified: false };
  }
}

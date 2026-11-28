import {
  BadRequestException,
  ConflictException,
  HttpException,
  HttpStatus,
  Injectable,
  Logger,
  NotFoundException,
  ServiceUnavailableException,
} from '@nestjs/common';
import { randomBytes } from 'crypto';
import { UserRepository } from '../Database/Repository/UserRepository';
import { MailService } from './MailService';

/** Délai minimal entre deux envois pour un même joueur : le bouton ne doit pas inonder une boîte de réception. */
export const EMAIL_VERIFICATION_COOLDOWN_MS = 60_000;

/**
 * Renvoyer le courrier de confirmation de l'adresse e-mail à son titulaire. Le joueur est celui du jeton : on écrit
 * toujours à l'adresse déjà enregistrée sur son compte, jamais à une adresse reçue dans la requête : ce bouton ne peut
 * pas servir à écrire à un tiers.
 *
 * Chaque envoi remplace le jeton précédent : l'ancien lien ne sert plus. Le délai entre deux envois est tenu en mémoire
 * (une seule instance de l'API tourne) ; il ne sert qu'à freiner les abus, pas à garantir quoi que ce soit.
 */
@Injectable()
export class EmailVerificationService {
  private readonly logger = new Logger(EmailVerificationService.name);
  private readonly lastSent = new Map<string, number>();

  constructor(
    private readonly userRepository: UserRepository,
    private readonly mailService: MailService,
  ) {}

  async resend(userId: string, now: number = Date.now()): Promise<void> {
    const user = await this.userRepository.findOneBy({ id: userId });

    if (!user) {
      throw new NotFoundException();
    }

    // Un compte invité ou un compte créé sans adresse n'a rien à confirmer.
    if (!user.email) {
      throw new BadRequestException('EMAIL_MISSING');
    }

    if (user.emailVerified) {
      throw new ConflictException('EMAIL_ALREADY_VERIFIED');
    }

    const last = this.lastSent.get(userId);

    if (last !== undefined && now - last < EMAIL_VERIFICATION_COOLDOWN_MS) {
      throw new HttpException('EMAIL_VERIFICATION_TOO_SOON', HttpStatus.TOO_MANY_REQUESTS);
    }

    const emailVerificationToken = randomBytes(32).toString('hex');

    try {
      await this.mailService.sendConfirmationEmail(user.email, user.displayName ?? '', emailVerificationToken);
    } catch (error) {
      // Le courrier n'est pas parti : l'ancien lien reste valable et le joueur peut réessayer tout de suite.
      this.logger.error(`Échec de l’envoi du courrier de confirmation (compte ${userId})`, error);

      throw new ServiceUnavailableException('EMAIL_SEND_FAILED');
    }

    // Le nouveau jeton n'est enregistré qu'une fois le courrier parti (sinon on invaliderait le lien déjà reçu).
    await this.userRepository.save({ ...user, emailVerificationToken });
    this.remember(userId, now);
  }

  private remember(userId: string, now: number): void {
    this.lastSent.set(userId, now);

    // On ne garde que les envois encore dans le délai : la table ne grossit pas indéfiniment.
    for (const [id, at] of this.lastSent) {
      if (now - at >= EMAIL_VERIFICATION_COOLDOWN_MS) {
        this.lastSent.delete(id);
      }
    }
  }
}

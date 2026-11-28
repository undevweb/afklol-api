import { BadRequestException, Injectable } from '@nestjs/common';
import { SocialNetworkLocalRepository } from '../Database/Repository/SocialNetworkLocalRepository';
import { tooManyRequests } from '../Function/tooManyRequests';
import { EncrDecrService } from './EncrDecrService';
import { RateLimiterService } from './RateLimiterService';

/** Mots de passe faux d'un même joueur avant blocage, et durée du blocage. */
export const PASSWORD_CHECK_MAX_FAILURES = 5;
export const PASSWORD_CHECK_BLOCK_MS = 15 * 60_000;

/**
 * Redemande le mot de passe d'un joueur déjà connecté avant une action grave (supprimer son compte, changer son
 * adresse e-mail) : une session volée ne doit pas suffire. Un compte sans mot de passe (Discord, Google...) n'a rien
 * à redonner.
 *
 * Les échecs sont comptés par joueur : sans limite, celui qui tient une session volée pourrait essayer les mots de
 * passe à volonté, puis prendre le compte pour de bon (et tous ceux où le même mot de passe sert). Après
 * `PASSWORD_CHECK_MAX_FAILURES` échecs, 429 `TOO_MANY_ATTEMPTS` pendant `PASSWORD_CHECK_BLOCK_MS`, même avec le bon
 * mot de passe ; un bon mot de passe remet le compte à zéro.
 */
@Injectable()
export class PasswordCheckService {
  constructor(
    private readonly localRepository: SocialNetworkLocalRepository,
    private readonly encrDecrService: EncrDecrService,
    private readonly limiter: RateLimiterService,
  ) {}

  async assertCurrentPassword(userId: string, password?: string): Promise<void> {
    const local = await this.localRepository.findByUserId(userId);

    if (!local?.password) {
      return;
    }

    if (!password) {
      throw new BadRequestException('PASSWORD_REQUIRED');
    }

    const key = `password-check:${userId}`;

    if (this.limiter.isBlocked(key, PASSWORD_CHECK_MAX_FAILURES, PASSWORD_CHECK_BLOCK_MS)) {
      throw tooManyRequests('TOO_MANY_ATTEMPTS');
    }

    if (!(await this.encrDecrService.useBcryptCompare(password, local.password))) {
      this.limiter.consume(key, PASSWORD_CHECK_MAX_FAILURES, PASSWORD_CHECK_BLOCK_MS);

      throw new BadRequestException('PASSWORD_INVALID');
    }

    this.limiter.reset(key);
  }
}

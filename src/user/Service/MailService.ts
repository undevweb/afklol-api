import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as nodemailer from 'nodemailer';
import type { Transporter } from 'nodemailer';
import { MailTemplateProvider, RenderedEmail } from './Mail/MailTemplateProvider';

/**
 * Envoi des emails transactionnels (confirmation de compte, réinitialisation de mot de passe).
 *
 * - Production/staging (`NODE_ENV` ou `ENVIRONMENT` = production) : SMTP_HOST et SMTP_PORT sont
 *   OBLIGATOIRES, l'appli refuse de démarrer sans (mieux que de ne jamais envoyer d'email).
 * - Dev local : sans SMTP_HOST, rien n'est envoyé et le mail (lien compris) est écrit dans la
 *   console. Avec Mailpit : SMTP_HOST=localhost, SMTP_PORT=1025 (interface sur :8025).
 */
@Injectable()
export class MailService {
  private readonly logger = new Logger(MailService.name);
  private readonly transporter: Transporter | null;

  constructor(
    private configService: ConfigService,
    private templateProvider: MailTemplateProvider,
  ) {
    const isProduction =
      this.configService.get('ENVIRONMENT') === 'production' || this.configService.get('NODE_ENV') === 'production';
    const host = isProduction
      ? this.configService.getOrThrow<string>('SMTP_HOST')
      : this.configService.get<string>('SMTP_HOST');

    if (!host) {
      this.transporter = null;
      this.logger.warn('SMTP_HOST absent : les emails ne seront pas envoyés (affichés dans la console).');
      return;
    }

    const user = this.configService.get<string>('SMTP_USER');
    const port = Number(
      isProduction ? this.configService.getOrThrow<string>('SMTP_PORT') : this.configService.get('SMTP_PORT', '1025'),
    );

    this.transporter = nodemailer.createTransport({
      host,
      port,
      secure: port === 465,
      auth: user ? { user, pass: this.configService.get<string>('SMTP_PASSWORD') } : undefined,
    });
  }

  private get fromAddress(): string {
    return this.configService.get<string>('SMTP_USER') || this.configService.getOrThrow<string>('MAIL_FROM');
  }

  async sendConfirmationEmail(to: string, displayName: string, token: string): Promise<void> {
    const frontendUrl = this.configService.getOrThrow<string>('FRONTEND_URL');
    const confirmUrl = `${frontendUrl}/auth/confirm-email?token=${token}`;

    await this.send(to, this.templateProvider.confirmationEmail(displayName, confirmUrl), confirmUrl);
  }

  async sendPasswordResetEmail(to: string, displayName: string, token: string): Promise<void> {
    const frontendUrl = this.configService.getOrThrow<string>('FRONTEND_URL');
    const resetUrl = `${frontendUrl}/auth/reset-password?token=${token}`;

    await this.send(to, this.templateProvider.passwordResetEmail(displayName, resetUrl), resetUrl);
  }

  private async send(to: string, { subject, html }: RenderedEmail, link: string): Promise<void> {
    if (!this.transporter) {
      // Uniquement hors production (voir le constructeur) : le lien contient un jeton secret.
      this.logger.log(`[email non envoyé] à ${to} — ${subject} — ${link}`);
      return;
    }

    await this.transporter.sendMail({ from: this.fromAddress, to, subject, html });
  }
}

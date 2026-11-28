import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { MailTemplateProvider, RenderedEmail } from '../../user/Service/Mail/MailTemplateProvider';
import { renderEmailLayout, emailTitle, emailParagraph, emailButton, emailMutedNote } from './EmailLayout';

/**
 * Emails par défaut du kit (neutres, en français). Pour personnaliser un projet : modifier ce
 * fichier et EmailLayout.ts, ou fournir une autre classe qui étend MailTemplateProvider et la
 * brancher dans MailTemplateModule.
 */
@Injectable()
export class DefaultMailTemplateProvider extends MailTemplateProvider {
  constructor(private configService: ConfigService) {
    super();
  }

  private get appName(): string {
    return this.configService.get<string>('APP_NAME') || 'Application';
  }

  confirmationEmail(displayName: string, confirmUrl: string): RenderedEmail {
    return {
      subject: `Confirme ton compte ${this.appName}`,
      html: renderEmailLayout({
        appName: this.appName,
        preheader: `Confirme ton adresse email pour activer ton compte ${this.appName}.`,
        bodyHtml:
          emailTitle(`Bienvenue ${displayName} !`) +
          emailParagraph("Plus qu'une étape pour activer ton compte : confirme ton adresse email.") +
          emailButton(confirmUrl, 'Confirmer mon compte') +
          emailMutedNote(`Le bouton ne fonctionne pas ? Copie ce lien : ${confirmUrl}`),
      }),
    };
  }

  passwordResetEmail(displayName: string, resetUrl: string): RenderedEmail {
    return {
      subject: `Réinitialise ton mot de passe ${this.appName}`,
      html: renderEmailLayout({
        appName: this.appName,
        preheader: `Réinitialise ton mot de passe ${this.appName} (lien valable 1 heure).`,
        bodyHtml:
          emailTitle(`Salut ${displayName},`) +
          emailParagraph('Voici ton lien pour choisir un nouveau mot de passe (valable 1 heure) :') +
          emailButton(resetUrl, 'Réinitialiser mon mot de passe') +
          emailMutedNote(`Le bouton ne fonctionne pas ? Copie ce lien : ${resetUrl}`) +
          emailMutedNote("Si tu n'es pas à l'origine de cette demande, ignore simplement cet email."),
      }),
    };
  }
}

export interface RenderedEmail {
  subject: string;
  html: string;
}

/**
 * Contrat que le module user/ (censé rester réutilisable d'un projet à l'autre) attend
 * pour composer ses emails — le rendu réel (branding, couleurs, wording) est fourni par
 * l'application consommatrice, jamais importé directement ici.
 */
export abstract class MailTemplateProvider {
  abstract confirmationEmail(displayName: string, confirmUrl: string): RenderedEmail;
  abstract passwordResetEmail(displayName: string, resetUrl: string): RenderedEmail;
}

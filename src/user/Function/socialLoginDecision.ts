/** Un compte existant qui porte la même adresse e-mail que celle donnée par le fournisseur (Google...). */
export interface EmailCandidate {
  userId: string;
  /** L'adresse du compte a été confirmée par son propriétaire (lien reçu par e-mail). */
  emailVerified: boolean;
  /** Ce compte a déjà un compte de ce fournisseur lié : il ne peut pas en recevoir un second. */
  hasProvider: boolean;
}

export interface SocialLoginInput {
  /** Adresse donnée par le fournisseur, `null` ou absente quand il n'en donne pas. */
  providerEmail?: string | null;
  /** Le fournisseur certifie que son titulaire contrôle cette adresse. */
  providerEmailVerified: boolean;
  candidates: EmailCandidate[];
}

export type SocialLoginDecision =
  /** Nouveau compte ; l'adresse n'y est mise que si le fournisseur la certifie. */
  | { action: 'create'; storeEmail: boolean }
  /**
   * Lier au compte existant. `takeOverUnverified` : l'adresse de ce compte n'a jamais été confirmée, donc quelqu'un
   * d'autre que le titulaire de l'adresse a pu le créer (et connaître son mot de passe) : il faut couper ses accès.
   */
  | { action: 'link'; userId: string; takeOverUnverified: boolean }
  /** Plusieurs comptes portent cette adresse : on ne devine pas lequel est le bon. */
  | { action: 'ambiguous' };

/** Une adresse comparable : sans espaces autour, sans tenir compte de la casse. */
export function normalizeEmail(email: string | null | undefined): string | null {
  const normalized = (email ?? '').trim().toLowerCase();

  return normalized === '' ? null : normalized;
}

/**
 * Que faire quand quelqu'un se connecte avec un fournisseur dont le compte n'est lié à personne.
 *
 * On ne rapproche un compte existant **que si le fournisseur certifie l'adresse** : sans cela, n'importe qui pourrait
 * se déclarer propriétaire d'une adresse chez un fournisseur laxiste et prendre le compte d'un autre. Quand elle est
 * certifiée, elle prouve que le titulaire de l'adresse est là : le compte existant est le sien, même si lui n'avait
 * pas encore confirmé l'adresse (c'est alors le créateur éventuel du compte qui doit perdre la main, voir
 * `takeOverUnverified`).
 */
export function decideSocialLogin(input: SocialLoginInput): SocialLoginDecision {
  const email = normalizeEmail(input.providerEmail);

  if (!email || !input.providerEmailVerified) {
    return { action: 'create', storeEmail: false };
  }

  const candidates = input.candidates.filter((candidate) => !candidate.hasProvider);

  if (candidates.length === 0) {
    return { action: 'create', storeEmail: true };
  }

  if (candidates.length > 1) {
    return { action: 'ambiguous' };
  }

  return { action: 'link', userId: candidates[0].userId, takeOverUnverified: !candidates[0].emailVerified };
}

import { createHash, timingSafeEqual } from 'crypto';

/** Le type porté par un jeton de rafraîchissement : refusé partout où l'on attend un jeton d'accès. */
export const REFRESH_TOKEN_TYPE = 'refresh';

/**
 * L'empreinte d'un jeton de rafraîchissement, telle qu'elle est enregistrée : SHA-256 du jeton entier.
 *
 * Pas bcrypt : bcrypt ne lit que les 72 premiers octets, soit, pour un JWT, l'en-tête et le début de l'identifiant du
 * joueur. Tous les jetons d'un même joueur avaient donc la même empreinte, et un jeton forgé sans le secret passait la
 * comparaison. Un jeton signé et aléatoire n'a pas besoin d'un hachage lent : ce n'est pas un mot de passe devinable.
 */
export function hashRefreshToken(token: string): string {
  return createHash('sha256').update(token, 'utf8').digest('hex');
}

/**
 * Deux empreintes sont-elles la même ? À temps constant ; une empreinte d'un autre format (un ancien hachage bcrypt) ne
 * correspond jamais : le joueur concerné se reconnecte une fois.
 */
export function sameRefreshTokenHash(stored: string, computed: string): boolean {
  const a = Buffer.from(stored, 'utf8');
  const b = Buffer.from(computed, 'utf8');

  return a.length === b.length && timingSafeEqual(a, b);
}

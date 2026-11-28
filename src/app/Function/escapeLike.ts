/** Le caractère d'échappement à déclarer avec `ESCAPE` : le point d'exclamation n'a aucun sens spécial en SQL. */
export const LIKE_ESCAPE = '!';

/**
 * Prépare un texte tapé par un utilisateur pour un `LIKE` / `ILIKE` « contient » : `%` et `_` redeviennent des
 * caractères ordinaires, sans quoi chercher « a_b » ou « 100% » trouverait n'importe quoi. À utiliser avec
 * `ESCAPE '!'`.
 */
export function escapeLike(text: string): string {
  return text.replace(/[!%_]/g, (character) => `${LIKE_ESCAPE}${character}`);
}

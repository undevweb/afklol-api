import { COMPOSITION_ROLES } from '../Enum/CompositionRoleEnum';

/**
 * Les erreurs d'un choix de champions `{ poste: clé }` : poste inconnu, clé qui n'est pas un entier, même champion à
 * deux postes. Une liste vide = valide. `known` (clés Riot présentes en base) est facultatif.
 */
export function picksErrors(picks: unknown, known?: Set<number>): string[] {
  if (typeof picks !== 'object' || picks === null || Array.isArray(picks)) {
    return ['COMPOSITION_PICKS_INVALID'];
  }

  const errors: string[] = [];
  const keys: number[] = [];

  for (const [role, key] of Object.entries(picks as Record<string, unknown>)) {
    if (!(COMPOSITION_ROLES as string[]).includes(role)) {
      errors.push('COMPOSITION_ROLE_UNKNOWN');
    } else if (typeof key !== 'number' || !Number.isInteger(key) || key <= 0) {
      errors.push('COMPOSITION_PICK_INVALID');
    } else {
      keys.push(key);

      if (known && !known.has(key)) {
        errors.push('COMPOSITION_CHAMPION_UNKNOWN');
      }
    }
  }

  if (new Set(keys).size !== keys.length) {
    errors.push('COMPOSITION_CHAMPION_DUPLICATED');
  }

  return [...new Set(errors)];
}

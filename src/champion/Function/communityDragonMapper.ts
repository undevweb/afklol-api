/** Extrait de `<champion>.bin.json` de CommunityDragon : seul l'enregistrement racine du champion est lu. */
interface CharacterRecord {
  damagePerLevelModifiable?: { baseValue?: number };
}

/**
 * L'attaque gagnée par niveau (`damagePerLevelModifiable.baseValue`) dans le fichier d'un champion de CommunityDragon,
 * ou `null` si l'enregistrement ou la valeur manque. La clé `Characters/<Nom>/CharacterRecords/Root` se cherche sans
 * tenir compte de la casse (le dossier est en minuscules, la clé garde la casse du jeu).
 */
export function attackDamagePerLevelFromCommunityDragon(file: unknown, apiName: string): number | null {
  if (typeof file !== 'object' || file === null) {
    return null;
  }

  const wanted = `characters/${apiName}/characterrecords/root`.toLowerCase();
  const entry = Object.entries(file).find(([key]) => key.toLowerCase() === wanted)?.[1] as CharacterRecord | undefined;
  const value = entry?.damagePerLevelModifiable?.baseValue;

  return typeof value === 'number' && Number.isFinite(value) ? value : null;
}

/** « 16.23.1 » → « 16.23 » : CommunityDragon range ses données par patch majeur.mineur. */
export function communityDragonPatch(version: string): string {
  return version.split('.').slice(0, 2).join('.');
}

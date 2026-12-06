import { PlatformEnum } from '../Enum/PlatformEnum';

/** Au plus ce nombre de tags essayés chez Riot pour un pseudo sans tag (chaque essai coûte un appel de la clé). */
export const MAX_TAG_GUESSES = 4;

/** Les tags les plus courants de chaque serveur, le tag par défaut d'abord. */
const TAGS: Record<PlatformEnum, string[]> = {
  [PlatformEnum.BR1]: ['BR1', 'BRZ', 'BR'],
  [PlatformEnum.EUN1]: ['EUNE', 'EUN1', 'EUN'],
  [PlatformEnum.EUW1]: ['EUW', 'EUW1', 'EUWE'],
  [PlatformEnum.JP1]: ['JP1', 'JP'],
  [PlatformEnum.KR]: ['KR1', 'KR'],
  [PlatformEnum.LA1]: ['LAN', 'LA1'],
  [PlatformEnum.LA2]: ['LAS', 'LA2'],
  [PlatformEnum.ME1]: ['ME1', 'MEA'],
  [PlatformEnum.NA1]: ['NA1', 'NA'],
  [PlatformEnum.OC1]: ['OCE', 'OC1'],
  [PlatformEnum.RU]: ['RU1', 'RU'],
  [PlatformEnum.SG2]: ['SG2', 'SG'],
  [PlatformEnum.TR1]: ['TR1', 'TR'],
  [PlatformEnum.TW2]: ['TW2', 'TW'],
  [PlatformEnum.VN2]: ['VN2', 'VN'],
};

/** Le tag par défaut d'un serveur (`EUW` pour euw1). */
export const defaultTagOf = (platform: PlatformEnum): string => TAGS[platform][0];

/** Un pseudo seul (sans « # ») : 3 à 16 caractères. Null si le format est faux ou si un tag est présent. */
export function parseGameName(input: string): string | null {
  const name = input.trim();

  return name.length >= 3 && name.length <= 16 && !name.includes('#') ? name : null;
}

/**
 * Les tags à essayer pour un pseudo seul, dans l'ordre : ceux déjà vus pour ce pseudo sur ce serveur (déjà connus de
 * la base), puis les tags courants du serveur ; sans doublon (casse comprise), plafonnés à `MAX_TAG_GUESSES`.
 */
export function candidateTags(platform: PlatformEnum, knownTags: string[], limit = MAX_TAG_GUESSES): string[] {
  const seen = new Set<string>();

  return [...knownTags, ...TAGS[platform]]
    .filter((tag) => {
      const key = tag.toLowerCase();

      return !seen.has(key) && seen.add(key);
    })
    .slice(0, limit);
}

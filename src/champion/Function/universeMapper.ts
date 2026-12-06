/**
 * Régions, peuples et classes des champions, lus dans les fiches publiques de la page Univers de Riot
 * (`universe-meeps.leagueoflegends.com`) : Data Dragon ne les fournit pas.
 */

/** Une fiche champion de la page Univers (seulement les champs lus). */
export interface UniverseChampion {
  slug?: string;
  'associated-faction-slug'?: string;
  races?: { slug?: string }[];
  roles?: { slug?: string }[];
}

export interface ChampionAffiliation {
  regions: string[];
  races: string[];
  classes: string[];
}

/** La région « sans région » de la page Univers : on ne la garde pas comme une région. */
export const UNAFFILIATED = 'unaffiliated';

/**
 * Les yordles (liste « Yordle Champions » de la page Yordle du wiki officiel, repérée le 2026-12-06) : la page Univers
 * ne distingue que les vastayas et les darkins. Identifiants Data Dragon en minuscules.
 */
export const YORDLE_IDS = [
  'corki',
  'fizz',
  'gnar',
  'heimerdinger',
  'kennen',
  'kled',
  'lulu',
  'poppy',
  'rumble',
  'teemo',
  'tristana',
  'veigar',
  'vex',
  'ziggs',
];

/** Les champions dont l'adresse Univers n'est pas l'identifiant Data Dragon en minuscules. */
const SLUG_ALIASES: Record<string, string> = { renataglasc: 'renata' };

/** L'identifiant Data Dragon (minuscules) d'un champion, lu dans l'adresse de son avatar. */
export function ddragonIdFromAvatar(avatar: string): string {
  return (
    avatar
      .split('/')
      .pop()
      ?.replace(/\.png$/i, '')
      .toLowerCase() ?? ''
  );
}

export function ddragonIdFromSlug(slug: string): string {
  return SLUG_ALIASES[slug] ?? slug;
}

export function affiliationFromUniverse(data: UniverseChampion, ddragonId: string): ChampionAffiliation {
  const faction = data['associated-faction-slug'];
  const races = (data.races ?? []).map((race) => race.slug).filter((slug): slug is string => !!slug);

  if (YORDLE_IDS.includes(ddragonId) && !races.includes('yordle')) {
    races.push('yordle');
  }

  return {
    regions: faction && faction !== UNAFFILIATED ? [faction] : [],
    races,
    classes: (data.roles ?? []).map((role) => role.slug).filter((slug): slug is string => !!slug),
  };
}

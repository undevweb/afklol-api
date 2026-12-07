/** Stats de base d'un champion (Data Dragon `stats`), les mêmes dans toutes les langues ; `perlevel` = gain/niveau. */
export interface ChampionStatsInterface {
  hp: number;
  hpperlevel: number;
  mp: number;
  mpperlevel: number;
  movespeed: number;
  armor: number;
  armorperlevel: number;
  spellblock: number;
  spellblockperlevel: number;
  attackrange: number;
  hpregen: number;
  hpregenperlevel: number;
  mpregen: number;
  mpregenperlevel: number;
  crit: number;
  critperlevel: number;
  attackdamage: number;
  /** Data Dragon donne 0 : la valeur vient de CommunityDragon (source communautaire non officielle). */
  attackdamageperlevel: number;
  attackspeed: number;
  attackspeedperlevel: number;
}

export const CHAMPION_STAT_KEYS: (keyof ChampionStatsInterface)[] = [
  'hp',
  'hpperlevel',
  'mp',
  'mpperlevel',
  'movespeed',
  'armor',
  'armorperlevel',
  'spellblock',
  'spellblockperlevel',
  'attackrange',
  'hpregen',
  'hpregenperlevel',
  'mpregen',
  'mpregenperlevel',
  'crit',
  'critperlevel',
  'attackdamage',
  'attackdamageperlevel',
  'attackspeed',
  'attackspeedperlevel',
];

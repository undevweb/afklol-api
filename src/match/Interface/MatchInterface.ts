/** Un joueur d'une partie : ce que l'écran de la partie affiche, sans le reste de la réponse Riot. */
export interface MatchParticipantInterface {
  participantId: number;
  puuid: string;
  riotId: string;
  championId: number;
  championName: string;
  champLevel: number;
  teamId: number;
  /** TOP, JUNGLE, MIDDLE, BOTTOM, UTILITY ou vide (modes sans postes). */
  position: string;
  win: boolean;
  kills: number;
  deaths: number;
  assists: number;
  /** Sbires + monstres de la jungle. */
  cs: number;
  visionScore: number;
  wardsPlaced: number;
  wardsKilled: number;
  controlWardsPlaced: number;
  gold: number;
  /** Les 6 objets puis le trinket (0 = vide). */
  items: number[];
  summoners: number[];
  /** Identifiants des runes choisies (les 6 de la page, puis 3 de fragments), keystone en premier. */
  perks: number[];
  primaryStyle: number;
  subStyle: number;
  damageToChampions: number;
  physicalDamage: number;
  magicDamage: number;
  trueDamage: number;
  damageTaken: number;
  damageMitigated: number;
  healing: number;
  damageToObjectives: number;
  damageToTurrets: number;
  turretKills: number;
  inhibitorKills: number;
  firstBlood: boolean;
  doubleKills: number;
  tripleKills: number;
  quadraKills: number;
  pentaKills: number;
  largestMultiKill: number;
  timeDead: number;
}

export interface MatchObjectiveInterface {
  first: boolean;
  kills: number;
}

export interface MatchTeamInterface {
  teamId: number;
  win: boolean;
  kills: number;
  gold: number;
  damage: number;
  objectives: Record<string, MatchObjectiveInterface>;
  bans: number[];
}

export interface MatchInterface {
  matchId: string;
  platform: string;
  queueId: number;
  /** 11 = Faille de l'invocateur, 12 = Abîme hurlant... : sert à choisir la carte de la timeline. */
  mapId: number;
  gameMode: string;
  gameCreation: number;
  /** Durée en secondes. */
  duration: number;
  version: string;
  /** Partie annulée (recréation) : pas de résultat. */
  remake: boolean;
  teams: MatchTeamInterface[];
  participants: MatchParticipantInterface[];
}

export interface MatchSummaryPlayerInterface {
  puuid: string;
  riotId: string;
  championId: number;
  championName: string;
  teamId: number;
}

/** Une ligne de l'historique : le joueur cherché en détail, les neuf autres en aperçu. */
export interface MatchSummaryInterface {
  matchId: string;
  queueId: number;
  gameMode: string;
  gameCreation: number;
  duration: number;
  remake: boolean;
  version: string;
  player: MatchParticipantInterface;
  teamKills: number;
  teamDamage: number;
  players: MatchSummaryPlayerInterface[];
}

export interface RiotAccountInterface {
  puuid: string;
  gameName: string;
  tagLine: string;
}

export interface MatchHistoryInterface {
  account: RiotAccountInterface;
  platform: string;
  start: number;
  /** Il y a peut-être d'autres parties après celles-ci. */
  hasMore: boolean;
  matches: MatchSummaryInterface[];
}

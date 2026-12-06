/** Les seuls champs lus des réponses Match-V5 / Account-V1 de Riot. */
export interface RiotAccountRaw {
  puuid: string;
  gameName: string;
  tagLine: string;
}

export interface RiotParticipantRaw {
  participantId: number;
  puuid: string;
  riotIdGameName?: string;
  riotIdTagline?: string;
  summonerName?: string;
  championId: number;
  championName: string;
  champLevel: number;
  teamId: number;
  teamPosition?: string;
  individualPosition?: string;
  win: boolean;
  kills: number;
  deaths: number;
  assists: number;
  totalMinionsKilled: number;
  neutralMinionsKilled: number;
  visionScore: number;
  wardsPlaced: number;
  wardsKilled: number;
  visionWardsBoughtInGame: number;
  goldEarned: number;
  item0: number;
  item1: number;
  item2: number;
  item3: number;
  item4: number;
  item5: number;
  item6: number;
  summoner1Id: number;
  summoner2Id: number;
  perks?: {
    statPerks?: { defense: number; flex: number; offense: number };
    styles?: { description: string; style: number; selections: { perk: number }[] }[];
  };
  totalDamageDealtToChampions: number;
  physicalDamageDealtToChampions: number;
  magicDamageDealtToChampions: number;
  trueDamageDealtToChampions: number;
  totalDamageTaken: number;
  damageSelfMitigated: number;
  totalHeal: number;
  damageDealtToObjectives: number;
  damageDealtToTurrets: number;
  turretKills: number;
  inhibitorKills: number;
  firstBloodKill: boolean;
  doubleKills: number;
  tripleKills: number;
  quadraKills: number;
  pentaKills: number;
  largestMultiKill: number;
  totalTimeSpentDead: number;
  gameEndedInEarlySurrender?: boolean;
}

export interface RiotTeamRaw {
  teamId: number;
  win: boolean;
  bans: { championId: number; pickTurn: number }[];
  objectives: Record<string, { first: boolean; kills: number }>;
}

export interface RiotMatchRaw {
  metadata: { matchId: string };
  info: {
    gameCreation: number;
    gameDuration: number;
    gameEndTimestamp?: number;
    gameMode: string;
    gameVersion: string;
    queueId: number;
    mapId: number;
    platformId: string;
    participants: RiotParticipantRaw[];
    teams: RiotTeamRaw[];
  };
}

export interface RiotTimelineEventRaw {
  timestamp: number;
  type: string;
  position?: { x: number; y: number };
  killerId?: number;
  victimId?: number;
  assistingParticipantIds?: number[];
  teamId?: number;
  killerTeamId?: number;
  monsterType?: string;
  monsterSubType?: string;
  buildingType?: string;
  towerType?: string;
  laneType?: string;
  wardType?: string;
  creatorId?: number;
  participantId?: number;
  itemId?: number;
  beforeId?: number;
  afterId?: number;
}

export interface RiotTimelineRaw {
  metadata: { matchId: string };
  info: {
    frames: {
      timestamp: number;
      participantFrames: Record<
        string,
        {
          position?: { x: number; y: number };
          totalGold: number;
          currentGold: number;
          xp: number;
          level: number;
          minionsKilled: number;
          jungleMinionsKilled: number;
        }
      >;
      events: RiotTimelineEventRaw[];
    }[];
  };
}

/** Summoner-V4 : seuls l'icône et le niveau sont lus. */
export interface RiotSummonerRaw {
  profileIconId: number;
  summonerLevel: number;
}

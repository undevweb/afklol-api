import {
  MatchInterface,
  MatchParticipantInterface,
  MatchSummaryInterface,
  MatchTeamInterface,
} from '../Interface/MatchInterface';
import { RiotMatchRaw, RiotParticipantRaw } from '../Interface/RiotRawInterface';

/** Une partie plus courte que ça, terminée par un vote d'abandon précoce, est une recréation. */
const REMAKE_MAX_SECONDS = 300;

export function mapParticipant(raw: RiotParticipantRaw): MatchParticipantInterface {
  const [primary, sub] = raw.perks?.styles ?? [];
  const stats = raw.perks?.statPerks;

  return {
    participantId: raw.participantId,
    puuid: raw.puuid,
    riotId: raw.riotIdGameName
      ? `${raw.riotIdGameName}#${raw.riotIdTagline ?? ''}`
      : (raw.summonerName ?? '').trim() || '—',
    championId: raw.championId,
    championName: raw.championName,
    champLevel: raw.champLevel,
    teamId: raw.teamId,
    position: raw.teamPosition || raw.individualPosition || '',
    win: raw.win,
    kills: raw.kills,
    deaths: raw.deaths,
    assists: raw.assists,
    cs: (raw.totalMinionsKilled ?? 0) + (raw.neutralMinionsKilled ?? 0),
    visionScore: raw.visionScore ?? 0,
    wardsPlaced: raw.wardsPlaced ?? 0,
    wardsKilled: raw.wardsKilled ?? 0,
    controlWardsPlaced: raw.visionWardsBoughtInGame ?? 0,
    gold: raw.goldEarned ?? 0,
    items: [raw.item0, raw.item1, raw.item2, raw.item3, raw.item4, raw.item5, raw.item6].map((id) => id ?? 0),
    summoners: [raw.summoner1Id, raw.summoner2Id],
    perks: [
      ...(primary?.selections ?? []).map((selection) => selection.perk),
      ...(sub?.selections ?? []).map((selection) => selection.perk),
      ...(stats ? [stats.offense, stats.flex, stats.defense] : []),
    ],
    primaryStyle: primary?.style ?? 0,
    subStyle: sub?.style ?? 0,
    damageToChampions: raw.totalDamageDealtToChampions ?? 0,
    physicalDamage: raw.physicalDamageDealtToChampions ?? 0,
    magicDamage: raw.magicDamageDealtToChampions ?? 0,
    trueDamage: raw.trueDamageDealtToChampions ?? 0,
    damageTaken: raw.totalDamageTaken ?? 0,
    damageMitigated: raw.damageSelfMitigated ?? 0,
    healing: raw.totalHeal ?? 0,
    damageToObjectives: raw.damageDealtToObjectives ?? 0,
    damageToTurrets: raw.damageDealtToTurrets ?? 0,
    turretKills: raw.turretKills ?? 0,
    inhibitorKills: raw.inhibitorKills ?? 0,
    firstBlood: !!raw.firstBloodKill,
    doubleKills: raw.doubleKills ?? 0,
    tripleKills: raw.tripleKills ?? 0,
    quadraKills: raw.quadraKills ?? 0,
    pentaKills: raw.pentaKills ?? 0,
    largestMultiKill: raw.largestMultiKill ?? 0,
    timeDead: raw.totalTimeSpentDead ?? 0,
  };
}

export function mapMatch(raw: RiotMatchRaw): MatchInterface {
  const { info } = raw;
  const participants = info.participants.map(mapParticipant);
  // Depuis la 11.20 la durée est en secondes ; avant, en millisecondes (et sans `gameEndTimestamp`).
  const duration = info.gameEndTimestamp ? info.gameDuration : Math.round(info.gameDuration / 1000);

  const teams: MatchTeamInterface[] = info.teams.map((team) => {
    const members = participants.filter((participant) => participant.teamId === team.teamId);

    return {
      teamId: team.teamId,
      win: team.win,
      kills: members.reduce((sum, member) => sum + member.kills, 0),
      gold: members.reduce((sum, member) => sum + member.gold, 0),
      damage: members.reduce((sum, member) => sum + member.damageToChampions, 0),
      objectives: team.objectives ?? {},
      bans: (team.bans ?? []).map((ban) => ban.championId).filter((id) => id > 0),
    };
  });

  return {
    matchId: raw.metadata.matchId,
    platform: info.platformId.toLowerCase(),
    queueId: info.queueId,
    mapId: info.mapId,
    gameMode: info.gameMode,
    gameCreation: info.gameCreation,
    duration,
    version: info.gameVersion,
    remake: duration < REMAKE_MAX_SECONDS && info.participants.some((p) => p.gameEndedInEarlySurrender),
    teams,
    participants,
  };
}

/** File des parties personnalisées (custom) : Riot interdit d'en afficher l'historique sans accord du joueur. */
export const CUSTOM_QUEUE_ID = 0;

/** La ligne d'historique d'une partie pour un joueur ; null si ce joueur n'y figure pas. */
export function summarizeMatch(match: MatchInterface, puuid: string): MatchSummaryInterface | null {
  const player = match.participants.find((participant) => participant.puuid === puuid);

  if (!player) {
    return null;
  }

  const team = match.teams.find((candidate) => candidate.teamId === player.teamId);

  return {
    matchId: match.matchId,
    queueId: match.queueId,
    gameMode: match.gameMode,
    gameCreation: match.gameCreation,
    duration: match.duration,
    remake: match.remake,
    version: match.version,
    player,
    teamKills: team?.kills ?? 0,
    teamDamage: team?.damage ?? 0,
    players: match.participants.map(({ puuid: id, riotId, championId, championName, teamId }) => ({
      puuid: id,
      riotId,
      championId,
      championName,
      teamId,
    })),
  };
}

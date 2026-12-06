import { TimelineEventInterface, TimelineEventType, TimelineInterface } from '../Interface/TimelineInterface';
import { RiotTimelineEventRaw, RiotTimelineRaw } from '../Interface/RiotRawInterface';

const KEPT_TYPES: TimelineEventType[] = [
  'CHAMPION_KILL',
  'ELITE_MONSTER_KILL',
  'BUILDING_KILL',
  'TURRET_PLATE_DESTROYED',
  'WARD_PLACED',
  'WARD_KILL',
  'ITEM_PURCHASED',
  'ITEM_SOLD',
  'ITEM_DESTROYED',
  'ITEM_UNDO',
];

/** Retire les champs absents : la timeline compactée est mise en base, autant qu'elle reste petite. */
const compact = <T extends object>(value: T): T =>
  Object.fromEntries(Object.entries(value).filter(([, v]) => v !== undefined && v !== '')) as T;

function mapEvent(raw: RiotTimelineEventRaw): TimelineEventInterface {
  const type = raw.type as TimelineEventType;
  const isMonster = type === 'ELITE_MONSTER_KILL';

  return compact({
    t: raw.timestamp,
    type,
    x: raw.position?.x,
    y: raw.position?.y,
    // Une balise détruite : `killerId` ; une balise posée : `creatorId`. 0 = le jeu (sbires, monstres).
    killerId: raw.killerId || undefined,
    victimId: raw.victimId,
    assistIds: raw.assistingParticipantIds?.length ? raw.assistingParticipantIds : undefined,
    teamId: isMonster ? raw.killerTeamId : raw.teamId,
    monsterType: raw.monsterType,
    monsterSubType: raw.monsterSubType,
    buildingType: raw.buildingType,
    towerType: raw.towerType,
    laneType: raw.laneType,
    wardType: raw.wardType,
    creatorId: raw.creatorId || undefined,
    participantId: raw.participantId,
    itemId: raw.itemId,
    beforeId: raw.beforeId,
    afterId: raw.afterId,
  });
}

/**
 * La timeline Match-V5 réduite à ce que la carte dessine : une position par joueur et par image (une par minute) et les
 * évènements qui se placent sur la carte. La réponse brute pèse plusieurs Mo (achats, compétences...).
 */
export function mapTimeline(raw: RiotTimelineRaw): TimelineInterface {
  const frames = raw.info.frames.map((frame) => ({
    t: frame.timestamp,
    players: Object.entries(frame.participantFrames)
      .filter(([, player]) => player.position)
      .map(([participantId, player]) => ({
        participantId: Number(participantId),
        x: Math.round(player.position!.x),
        y: Math.round(player.position!.y),
        gold: player.totalGold,
        level: player.level,
        cs: player.minionsKilled + player.jungleMinionsKilled,
        xp: player.xp ?? 0,
        currentGold: player.currentGold ?? 0,
      })),
  }));

  const events = raw.info.frames
    .flatMap((frame) => frame.events)
    .filter((event) => (KEPT_TYPES as string[]).includes(event.type))
    .map(mapEvent)
    .sort((a, b) => a.t - b.t);

  return { matchId: raw.metadata.matchId, frames, events };
}

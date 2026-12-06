import { mapTimeline } from './timelineMapper';
import { RiotTimelineRaw } from '../Interface/RiotRawInterface';

const frame = (timestamp: number, events: RiotTimelineRaw['info']['frames'][number]['events'] = []) => ({
  timestamp,
  participantFrames: {
    '1': {
      position: { x: 100.4, y: 200.6 },
      totalGold: 500,
      currentGold: 40,
      xp: 80,
      level: 1,
      minionsKilled: 2,
      jungleMinionsKilled: 1,
    },
    '2': { totalGold: 500, currentGold: 40, xp: 80, level: 1, minionsKilled: 0, jungleMinionsKilled: 0 },
  },
  events,
});

describe('mapTimeline', () => {
  const timeline = mapTimeline({
    metadata: { matchId: 'EUW1_1' },
    info: {
      frames: [
        frame(0),
        frame(60000, [
          { timestamp: 61000, type: 'ITEM_PURCHASED', participantId: 1, itemId: 1055 },
          {
            timestamp: 65000,
            type: 'CHAMPION_KILL',
            position: { x: 5, y: 6 },
            killerId: 1,
            victimId: 2,
            assistingParticipantIds: [3],
          },
          { timestamp: 62000, type: 'WARD_PLACED', creatorId: 4, wardType: 'YELLOW_TRINKET' },
          {
            timestamp: 63000,
            type: 'ELITE_MONSTER_KILL',
            killerId: 1,
            killerTeamId: 100,
            monsterType: 'DRAGON',
            monsterSubType: 'FIRE_DRAGON',
            position: { x: 9, y: 9 },
          },
          {
            timestamp: 64000,
            type: 'BUILDING_KILL',
            teamId: 200,
            killerId: 0,
            buildingType: 'TOWER_BUILDING',
            position: { x: 1, y: 1 },
          },
        ]),
      ],
    },
  });

  it('garde la position arrondie de chaque joueur et saute ceux sans position', () => {
    expect(timeline.frames[0].players).toEqual([
      { participantId: 1, x: 100, y: 201, gold: 500, level: 1, cs: 3, xp: 80, currentGold: 40 },
    ]);
  });

  it('garde les évènements de la carte et des objets, triés par date, sans les autres', () => {
    expect(timeline.events.map((event) => event.type)).toEqual([
      'ITEM_PURCHASED',
      'WARD_PLACED',
      'ELITE_MONSTER_KILL',
      'BUILDING_KILL',
      'CHAMPION_KILL',
    ]);
  });

  it('rattache l’équipe : tueuse pour un monstre, perdante pour un bâtiment', () => {
    const [, , monster, building] = timeline.events;

    expect(monster).toMatchObject({ teamId: 100, monsterType: 'DRAGON', x: 9 });
    expect(building).toMatchObject({ teamId: 200, buildingType: 'TOWER_BUILDING' });
    expect(building.killerId).toBeUndefined();
  });
});

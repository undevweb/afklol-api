import { mapMatch, summarizeMatch } from './matchMapper';
import { RiotMatchRaw, RiotParticipantRaw } from '../Interface/RiotRawInterface';

const participant = (id: number, teamId: number, extra: Partial<RiotParticipantRaw> = {}): RiotParticipantRaw =>
  ({
    participantId: id,
    puuid: `puuid-${id}`,
    riotIdGameName: `Joueur${id}`,
    riotIdTagline: 'EUW',
    championId: 100 + id,
    championName: `Champ${id}`,
    champLevel: 15,
    teamId,
    teamPosition: 'TOP',
    win: teamId === 100,
    kills: id,
    deaths: 2,
    assists: 3,
    totalMinionsKilled: 150,
    neutralMinionsKilled: 10,
    visionScore: 20,
    goldEarned: 10000,
    item0: 3006,
    item1: 0,
    item2: 0,
    item3: 0,
    item4: 0,
    item5: 0,
    item6: 3340,
    summoner1Id: 4,
    summoner2Id: 14,
    perks: {
      statPerks: { offense: 5005, flex: 5008, defense: 5011 },
      styles: [
        { description: 'primaryStyle', style: 8000, selections: [{ perk: 8010 }, { perk: 9111 }] },
        { description: 'subStyle', style: 8100, selections: [{ perk: 8139 }] },
      ],
    },
    totalDamageDealtToChampions: 1000 * id,
    ...extra,
  }) as RiotParticipantRaw;

const raw = (extra: Partial<RiotMatchRaw['info']> = {}): RiotMatchRaw => ({
  metadata: { matchId: 'EUW1_1' },
  info: {
    gameCreation: 1,
    gameDuration: 1800,
    gameEndTimestamp: 2,
    gameMode: 'CLASSIC',
    gameVersion: '16.23.1',
    queueId: 420,
    mapId: 11,
    platformId: 'EUW1',
    participants: [participant(1, 100), participant(2, 100), participant(3, 200)],
    teams: [
      {
        teamId: 100,
        win: true,
        bans: [
          { championId: 5, pickTurn: 1 },
          { championId: -1, pickTurn: 2 },
        ],
        objectives: { baron: { first: true, kills: 1 } },
      },
      { teamId: 200, win: false, bans: [], objectives: {} },
    ],
    ...extra,
  },
});

describe('mapMatch', () => {
  it('garde les champs affichés : riotId, cs, runes, objets', () => {
    const [first] = mapMatch(raw()).participants;

    expect(first.riotId).toBe('Joueur1#EUW');
    expect(first.cs).toBe(160);
    expect(first.items).toEqual([3006, 0, 0, 0, 0, 0, 3340]);
    expect(first.perks).toEqual([8010, 9111, 8139, 5005, 5008, 5011]);
    expect([first.primaryStyle, first.subStyle]).toEqual([8000, 8100]);
  });

  it('additionne les équipes et retire les bans vides', () => {
    const { teams } = mapMatch(raw());

    expect(teams[0]).toMatchObject({ teamId: 100, kills: 3, damage: 3000, gold: 20000, bans: [5] });
  });

  it('convertit la durée des anciennes parties (millisecondes, sans gameEndTimestamp)', () => {
    expect(mapMatch(raw({ gameEndTimestamp: undefined, gameDuration: 1_800_000 })).duration).toBe(1800);
  });

  it('reconnaît une recréation', () => {
    const remake = raw({ gameDuration: 200, participants: [participant(1, 100, { gameEndedInEarlySurrender: true })] });

    expect(mapMatch(remake).remake).toBe(true);
    expect(mapMatch(raw()).remake).toBe(false);
  });
});

describe('summarizeMatch', () => {
  it('résume la partie pour le joueur cherché', () => {
    const summary = summarizeMatch(mapMatch(raw()), 'puuid-2');

    expect(summary?.player.riotId).toBe('Joueur2#EUW');
    expect(summary).toMatchObject({ teamKills: 3, teamDamage: 3000 });
    expect(summary?.players).toHaveLength(3);
  });

  it('rend null si le joueur n’y figure pas', () => {
    expect(summarizeMatch(mapMatch(raw()), 'inconnu')).toBeNull();
  });
});

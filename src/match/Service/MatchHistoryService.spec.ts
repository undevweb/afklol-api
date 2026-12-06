import { MatchHistoryService } from './MatchHistoryService';
import { RiotCacheService } from './RiotCacheService';
import { RiotHttpService } from './RiotHttpService';
import { PlatformEnum } from '../Enum/PlatformEnum';

/** Un cache qui ne garde rien : chaque appel va jusqu'au chargeur. */
const noCache = { remember: (_key: string, _ttl: number | null, load: () => Promise<unknown>) => load() };

const match = (id: string, puuid: string) => ({
  metadata: { matchId: id },
  info: {
    gameCreation: 1,
    gameDuration: 1500,
    gameEndTimestamp: 2,
    gameMode: 'CLASSIC',
    gameVersion: '16.23.1',
    queueId: 420,
    platformId: 'EUW1',
    participants: [
      { participantId: 1, puuid, riotIdGameName: 'Moi', riotIdTagline: 'EUW', teamId: 100, win: true, kills: 1 },
    ],
    teams: [{ teamId: 100, win: true, bans: [], objectives: {} }],
  },
});

describe('MatchHistoryService', () => {
  const get = jest.fn();
  const service = new MatchHistoryService(
    { get } as unknown as RiotHttpService,
    noCache as unknown as RiotCacheService,
  );

  beforeEach(() => get.mockReset());

  it('résout le Riot ID, liste les parties et les résume', async () => {
    get.mockImplementation((_host: string, path: string) => {
      if (path.includes('by-riot-id')) {
        return Promise.resolve({ puuid: 'p1', gameName: 'Moi', tagLine: 'EUW' });
      }

      if (path.includes('/ids')) {
        return Promise.resolve(['EUW1_11111', 'EUW1_22222']);
      }

      return Promise.resolve(match(path.split('/').pop() as string, 'p1'));
    });

    const history = await service.getHistory(PlatformEnum.EUW1, 'Mon Pseudo#EUW', 0, 2);

    expect(get).toHaveBeenCalledWith('europe', '/riot/account/v1/accounts/by-riot-id/Mon%20Pseudo/EUW');
    expect(get).toHaveBeenCalledWith('europe', '/lol/match/v5/matches/by-puuid/p1/ids?start=0&count=2');
    expect(history.matches.map((m) => m.matchId)).toEqual(['EUW1_11111', 'EUW1_22222']);
    expect(history.hasMore).toBe(true);
    expect(history.account.puuid).toBe('p1');
  });

  it('signale un joueur inconnu (404)', async () => {
    get.mockResolvedValue(null);

    await expect(service.getHistory(PlatformEnum.EUW1, 'Inconnu#EUW', 0, 10)).rejects.toMatchObject({
      status: 404,
      response: { message: 'PLAYER_NOT_FOUND' },
    });
  });

  it('refuse un Riot ID mal formé sans appeler Riot', async () => {
    await expect(service.getHistory(PlatformEnum.EUW1, 'sans-tag', 0, 10)).rejects.toMatchObject({ status: 400 });
    expect(get).not.toHaveBeenCalled();
  });

  it('refuse un identifiant de partie inventé (jamais transmis à Riot)', async () => {
    await expect(service.getMatch('../../admin')).rejects.toMatchObject({ status: 400 });
    await expect(service.getTimeline('ZZZ_12345')).rejects.toMatchObject({ status: 400 });
    expect(get).not.toHaveBeenCalled();
  });

  it('une timeline absente chez Riot donne 404 TIMELINE_NOT_FOUND', async () => {
    get.mockResolvedValue(null);

    await expect(service.getTimeline('EUW1_12345')).rejects.toMatchObject({
      response: { message: 'TIMELINE_NOT_FOUND' },
    });
  });
});

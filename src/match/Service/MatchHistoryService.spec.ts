import { MatchHistoryService } from './MatchHistoryService';
import { RiotCacheService } from './RiotCacheService';
import { RiotHttpService } from './RiotHttpService';
import { RiotAccountService } from './RiotAccountService';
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
  const canSpare = jest.fn();
  const record = jest.fn();
  const knownTags = jest.fn();
  const service = new MatchHistoryService(
    { get, canSpare } as unknown as RiotHttpService,
    noCache as unknown as RiotCacheService,
    { record, knownTags } as unknown as RiotAccountService,
  );

  beforeEach(() => {
    get.mockReset();
    canSpare.mockReset().mockReturnValue(true);
    record.mockReset().mockResolvedValue(undefined);
    knownTags.mockReset().mockResolvedValue([]);
  });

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

  it('ne montre jamais les parties personnalisées (file 0), ni leur détail ni leur timeline', async () => {
    const custom = match('EUW1_33333', 'p1');
    custom.info.queueId = 0;
    get.mockImplementation((_host: string, path: string) => {
      if (path.includes('by-riot-id')) {
        return Promise.resolve({ puuid: 'p1', gameName: 'Moi', tagLine: 'EUW' });
      }

      if (path.includes('/ids')) {
        return Promise.resolve(['EUW1_11111', 'EUW1_33333']);
      }

      return Promise.resolve(path.endsWith('EUW1_33333') ? custom : match(path.split('/').pop() as string, 'p1'));
    });

    const history = await service.getHistory(PlatformEnum.EUW1, 'Moi#EUW', 0, 2);

    expect(history.matches.map((m) => m.matchId)).toEqual(['EUW1_11111']);
    await expect(service.getMatch('EUW1_33333')).rejects.toMatchObject({ status: 404 });
    await expect(service.getTimeline('EUW1_33333')).rejects.toMatchObject({ status: 404 });
  });

  it('signale un joueur inconnu (404)', async () => {
    get.mockResolvedValue(null);

    await expect(service.getHistory(PlatformEnum.EUW1, 'Inconnu#EUW', 0, 10)).rejects.toMatchObject({
      status: 404,
      response: { message: 'PLAYER_NOT_FOUND' },
    });
  });

  it('refuse un Riot ID mal formé sans appeler Riot', async () => {
    await expect(service.getHistory(PlatformEnum.EUW1, 'Nom#', 0, 10)).rejects.toMatchObject({ status: 400 });
    await expect(service.getHistory(PlatformEnum.EUW1, 'ab', 0, 10)).rejects.toMatchObject({ status: 400 });
    expect(get).not.toHaveBeenCalled();
  });

  it('enregistre le compte trouvé (première page seulement)', async () => {
    get.mockImplementation((_host: string, path: string) =>
      Promise.resolve(path.includes('by-riot-id') ? { puuid: 'p1', gameName: 'Moi', tagLine: 'EUW' } : []),
    );

    await service.getHistory(PlatformEnum.EUW1, 'Moi#EUW', 0, 10);
    await service.getHistory(PlatformEnum.EUW1, 'Moi#EUW', 10, 10);

    expect(record).toHaveBeenCalledTimes(1);
    expect(record).toHaveBeenCalledWith({ puuid: 'p1', gameName: 'Moi', tagLine: 'EUW' }, PlatformEnum.EUW1);
  });

  describe('pseudo seul (sans #)', () => {
    const accountFor = (tags: string[]) => (_host: string, path: string) => {
      const tag = path.split('/').pop() as string;

      if (path.includes('by-riot-id')) {
        return Promise.resolve(tags.includes(tag) ? { puuid: 'p1', gameName: 'Moi', tagLine: tag } : null);
      }

      return Promise.resolve([]);
    };

    it("essaie le tag par défaut de la région d'abord", async () => {
      get.mockImplementation(accountFor(['EUW']));

      const history = await service.getHistory(PlatformEnum.EUW1, 'Moi', 0, 10);

      expect(history.account.tagLine).toBe('EUW');
      expect(get).toHaveBeenNthCalledWith(1, 'europe', '/riot/account/v1/accounts/by-riot-id/Moi/EUW');
    });

    it("essaie d'abord les tags déjà vus pour ce pseudo, puis les tags courants", async () => {
      knownTags.mockResolvedValue(['0001']);
      get.mockImplementation(accountFor(['EUW1']));

      const history = await service.getHistory(PlatformEnum.EUW1, 'Moi', 0, 10);
      const paths = (get.mock.calls as [string, string][]).map(([, path]) => path);
      const tried = paths.filter((path) => path.includes('by-riot-id')).map((path) => path.split('/').pop());

      expect(tried).toEqual(['0001', 'EUW', 'EUW1']);
      expect(history.account.tagLine).toBe('EUW1');
    });

    it('rend TAG_REQUIRED (404) après au plus 4 essais', async () => {
      get.mockResolvedValue(null);

      await expect(service.getHistory(PlatformEnum.EUW1, 'Moi', 0, 10)).rejects.toMatchObject({
        status: 404,
        response: { message: 'TAG_REQUIRED' },
      });
      expect(get).toHaveBeenCalledTimes(3);
      expect(record).not.toHaveBeenCalled();
    });

    it("s'arrête dès que la clé Riot n'a plus de marge (jamais le premier essai)", async () => {
      get.mockResolvedValue(null);
      canSpare.mockReturnValue(false);

      await expect(service.getHistory(PlatformEnum.EUW1, 'Moi', 0, 10)).rejects.toMatchObject({
        response: { message: 'TAG_REQUIRED' },
      });
      expect(get).toHaveBeenCalledTimes(1);
    });

    it('un Riot ID complet inconnu reste PLAYER_NOT_FOUND et ne devine rien', async () => {
      get.mockResolvedValue(null);

      await expect(service.getHistory(PlatformEnum.EUW1, 'Moi#ZZZ', 0, 10)).rejects.toMatchObject({
        response: { message: 'PLAYER_NOT_FOUND' },
      });
      expect(get).toHaveBeenCalledTimes(1);
    });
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

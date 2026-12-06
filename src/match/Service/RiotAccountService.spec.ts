import { RiotAccountService, SUGGESTION_LIMIT } from './RiotAccountService';
import { RiotAccountRepository } from '../Database/Repository/RiotAccountRepository';
import { RiotHttpService } from './RiotHttpService';
import { PlatformEnum } from '../Enum/PlatformEnum';
import { WinstonLogger } from '../../logger/winston-logger';

describe('RiotAccountService', () => {
  const repository = {
    findByPuuid: jest.fn(),
    findTagsOfName: jest.fn(),
    searchByPrefix: jest.fn(),
    upsertAccount: jest.fn(),
    deleteSeenBefore: jest.fn(),
  };
  const http = { get: jest.fn(), canSpare: jest.fn() };
  const logger = { warn: jest.fn() };
  const account = { puuid: 'p1', gameName: 'Faker', tagLine: 'KR1' };
  let service: RiotAccountService;

  beforeEach(() => {
    Object.values({ ...repository, ...http, ...logger }).forEach((fn) => fn.mockReset());
    repository.findByPuuid.mockResolvedValue(null);
    http.canSpare.mockReturnValue(true);
    service = new RiotAccountService(
      repository as unknown as RiotAccountRepository,
      http as unknown as RiotHttpService,
      logger as unknown as WinstonLogger,
    );
  });

  it('enregistre un nouveau compte avec son icône et son niveau', async () => {
    http.get.mockResolvedValue({ profileIconId: 29, summonerLevel: 700 });

    await service.record(account, PlatformEnum.KR);

    expect(http.get).toHaveBeenCalledWith('kr', '/lol/summoner/v4/summoners/by-puuid/p1');
    expect(repository.upsertAccount).toHaveBeenCalledWith(
      expect.objectContaining({
        puuid: 'p1',
        gameName: 'Faker',
        tagLine: 'KR1',
        nameKey: 'faker',
        platform: 'kr',
        profileIconId: 29,
        summonerLevel: 700,
      }),
    );
  });

  it("ne relit pas le profil d'un compte vu il y a moins d'un jour", async () => {
    repository.findByPuuid.mockResolvedValue({ profileFetchedAt: new Date() });

    await service.record(account, PlatformEnum.KR);

    expect(http.get).not.toHaveBeenCalled();
    expect((repository.upsertAccount.mock.calls as unknown[][])[0][0]).not.toHaveProperty('profileIconId');
  });

  it('enregistre quand même si le profil est indisponible', async () => {
    http.get.mockRejectedValue(new Error('429'));

    await service.record(account, PlatformEnum.KR);

    expect(repository.upsertAccount).toHaveBeenCalledTimes(1);
    expect((repository.upsertAccount.mock.calls as unknown[][])[0][0]).not.toHaveProperty('profileIconId');
  });

  it("n'appelle pas Riot pour le profil quand la clé n'a plus de marge", async () => {
    http.canSpare.mockReturnValue(false);

    await service.record(account, PlatformEnum.KR);

    expect(http.get).not.toHaveBeenCalled();
    expect(repository.upsertAccount).toHaveBeenCalledTimes(1);
  });

  it('ne fait jamais échouer la recherche si la base échoue', async () => {
    repository.findByPuuid.mockRejectedValue(new Error('base'));

    await expect(service.record(account, PlatformEnum.KR)).resolves.toBeUndefined();
    expect(logger.warn).toHaveBeenCalled();
  });

  it('purge les comptes non revus depuis un an, au plus une fois par heure', async () => {
    http.get.mockResolvedValue(null);

    await service.record(account, PlatformEnum.KR);
    await service.record(account, PlatformEnum.KR);

    expect(repository.deleteSeenBefore).toHaveBeenCalledTimes(1);
    const limit = (repository.deleteSeenBefore.mock.calls as Date[][])[0][0];

    expect(Math.round((Date.now() - limit.getTime()) / 86_400_000)).toBe(365);
  });

  describe('suggest', () => {
    it('cherche par préfixe de pseudo, en minuscules', async () => {
      repository.searchByPrefix.mockResolvedValue([
        { gameName: 'Faker', tagLine: 'KR1', platform: 'kr', profileIconId: 29, summonerLevel: 700 },
        { gameName: 'FakerFan', tagLine: 'EUW', platform: 'euw1', profileIconId: null, summonerLevel: undefined },
      ]);

      const result = await service.suggest(' Fak ', null);

      expect(repository.searchByPrefix).toHaveBeenCalledWith('fak', null, null, SUGGESTION_LIMIT);
      expect(result).toEqual([
        { gameName: 'Faker', tagLine: 'KR1', platform: 'kr', profileIconId: 29, summonerLevel: 700 },
        { gameName: 'FakerFan', tagLine: 'EUW', platform: 'euw1', profileIconId: null, summonerLevel: null },
      ]);
    });

    it('filtre aussi le tag et le serveur quand ils sont donnés', async () => {
      repository.searchByPrefix.mockResolvedValue([]);

      await service.suggest('Fak#K', PlatformEnum.KR);

      expect(repository.searchByPrefix).toHaveBeenCalledWith('fak', 'k', 'kr', SUGGESTION_LIMIT);
    });

    it('ne cherche rien sous 2 lettres', async () => {
      expect(await service.suggest('F', null)).toEqual([]);
      expect(await service.suggest('#KR', null)).toEqual([]);
      expect(repository.searchByPrefix).not.toHaveBeenCalled();
    });
  });
});

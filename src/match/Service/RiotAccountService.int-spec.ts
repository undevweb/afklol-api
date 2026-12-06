import { createTestSchema, TestSchema } from '../../../test/helpers/pgTestSchema';
import { RiotAccountEntity } from '../Database/Entity/RiotAccountEntity';
import { RiotAccountRepository } from '../Database/Repository/RiotAccountRepository';
import { PlatformEnum } from '../Enum/PlatformEnum';
import { RiotAccountService } from './RiotAccountService';
import { RiotHttpService } from './RiotHttpService';
import { WinstonLogger } from '../../logger/winston-logger';

/** Les comptes déjà trouvés, sur un vrai Postgres : upsert par puuid, recherche par préfixe, purge. */
describe('RiotAccountService (Postgres réel)', () => {
  let db: TestSchema;
  let repository: RiotAccountRepository;
  let service: RiotAccountService;
  const get = jest.fn();

  beforeAll(async () => {
    db = await createTestSchema();
    repository = new RiotAccountRepository(db.dataSource.getRepository(RiotAccountEntity));
    service = new RiotAccountService(
      repository,
      { get, canSpare: () => true } as unknown as RiotHttpService,
      { warn: jest.fn() } as unknown as WinstonLogger,
    );
  }, 120_000);

  afterAll(async () => {
    await db?.drop();
  });

  beforeEach(async () => {
    get.mockReset().mockResolvedValue({ profileIconId: 12, summonerLevel: 345 });
    await db.dataSource.getRepository(RiotAccountEntity).clear();
  });

  const rows = () => db.dataSource.getRepository(RiotAccountEntity).find({ order: { gameName: 'ASC' } });

  it('met à jour le même compte (puuid) quand son Riot ID change, sans doublon', async () => {
    await service.record({ puuid: 'p1', gameName: 'Ancien', tagLine: 'EUW' }, PlatformEnum.EUW1);
    await service.record({ puuid: 'p1', gameName: 'Nouveau', tagLine: 'XYZ' }, PlatformEnum.EUW1);

    const all = await rows();

    expect(all).toHaveLength(1);
    expect(all[0]).toMatchObject({ gameName: 'Nouveau', tagLine: 'XYZ', nameKey: 'nouveau', summonerLevel: 345 });
    expect(get).toHaveBeenCalledTimes(1);
  });

  it('suggère par préfixe sans tenir compte de la casse, filtré par serveur et par tag', async () => {
    await service.record({ puuid: 'p1', gameName: 'Faker', tagLine: 'KR1' }, PlatformEnum.KR);
    await service.record({ puuid: 'p2', gameName: 'FakerFan', tagLine: 'EUW' }, PlatformEnum.EUW1);
    await service.record({ puuid: 'p3', gameName: 'Zed', tagLine: 'EUW' }, PlatformEnum.EUW1);

    expect((await service.suggest('FAK', null)).map((s) => s.gameName).sort()).toEqual(['Faker', 'FakerFan']);
    expect((await service.suggest('fak', PlatformEnum.EUW1)).map((s) => s.gameName)).toEqual(['FakerFan']);
    expect((await service.suggest('fak#k', null)).map((s) => `${s.gameName}#${s.tagLine}`)).toEqual(['Faker#KR1']);
    expect(await service.suggest('Fakerx', null)).toEqual([]);
  });

  it('les jokers LIKE saisis ne sont pas des motifs', async () => {
    await service.record({ puuid: 'p1', gameName: 'Faker', tagLine: 'KR1' }, PlatformEnum.KR);
    await service.record({ puuid: 'p2', gameName: 'A_b', tagLine: 'EUW' }, PlatformEnum.EUW1);

    expect(await service.suggest('%%', null)).toEqual([]);
    expect(await service.suggest('__', null)).toEqual([]);
    expect((await service.suggest('a_', null)).map((s) => s.gameName)).toEqual(['A_b']);
  });

  it("rend les tags déjà vus pour un pseudo exact, les plus récents d'abord", async () => {
    await service.record({ puuid: 'p1', gameName: 'Moi', tagLine: 'AAA' }, PlatformEnum.EUW1);
    await service.record({ puuid: 'p2', gameName: 'moi', tagLine: 'BBB' }, PlatformEnum.EUW1);
    await service.record({ puuid: 'p3', gameName: 'Moi', tagLine: 'CCC' }, PlatformEnum.NA1);

    expect(await service.knownTags('MOI', PlatformEnum.EUW1, 5)).toEqual(['BBB', 'AAA']);
  });

  it("efface les comptes non revus depuis plus d'un an", async () => {
    await service.record({ puuid: 'p1', gameName: 'Vieux', tagLine: 'EUW' }, PlatformEnum.EUW1);
    await db.dataSource
      .getRepository(RiotAccountEntity)
      .update({ puuid: 'p1' }, { lastSeenAt: new Date(Date.now() - 400 * 86_400_000) });
    await repository.upsertAccount({
      puuid: 'p2',
      gameName: 'Recent',
      tagLine: 'EUW',
      nameKey: 'recent',
      platform: 'euw1',
      lastSeenAt: new Date(),
    });

    await repository.deleteSeenBefore(new Date(Date.now() - 365 * 86_400_000));

    expect((await rows()).map((row) => row.gameName)).toEqual(['Recent']);
  });
});

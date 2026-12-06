import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import type { App } from 'supertest/types';
import { createTestSchema, TestSchema } from '../../../test/helpers/pgTestSchema';
import { validationPipeApp } from '../../app/Api/Validation/validationPipeApp';
import { WinstonLogger } from '../../logger/winston-logger';
import { ChampionController } from '../Api/Controller/ChampionController';
import { ChampionEntity } from '../Database/Entity/ChampionEntity';
import { SkinEntity } from '../Database/Entity/SkinEntity';
import { ChampionRepository } from '../Database/Repository/ChampionRepository';
import { VersionRepository } from '../Database/Repository/VersionRepository';
import { VersionEntity } from '../Database/Entity/VersionEntity';
import { DATA_DRAGON_LANG, LOCALES } from '../Enum/LocaleEnum';
import { ChampionManager } from '../Manager/ChampionManager';
import { ChampionSyncService } from './ChampionSyncService';
import { RiotApiService, RiotChampionData } from './RiotApiService';
import { UniverseApiService } from './UniverseApiService';

const champion = (lang: string): RiotChampionData => ({
  id: 'Ahri',
  key: '103',
  name: `Ahri (${lang})`,
  title: `titre ${lang}`,
  blurb: `blurb ${lang}`,
  lore: `lore ${lang}`,
  allytips: [`allié ${lang}`],
  enemytips: [`ennemi ${lang}`],
  info: { attack: 3, defense: 4, magic: 8, difficulty: 5 },
  skins: [
    { id: '103000', num: 0, name: `default ${lang}` },
    { id: '103001', num: 1, name: `Dynastie ${lang}` },
    { id: '103086', num: 86, name: `Dynastie rubis ${lang}`, parentSkin: 1 },
  ],
  passive: { name: `Passif ${lang}`, description: `desc passif ${lang}`, image: { full: 'P.png' } },
  spells: ['Q', 'W', 'E', 'R'].map((slot) => ({
    name: `${slot} ${lang}`,
    description: `desc ${slot} ${lang}`,
    image: { full: `${slot}.png` },
  })),
});

interface Body {
  name?: string;
  skins?: { name: string; chromas?: { name: string }[] }[];
  spells?: { slot: string; name: string }[];
  info?: unknown;
}

describe('import multilingue + routes publiques (Postgres réel)', () => {
  let db: TestSchema;
  let app: INestApplication;
  let sync: ChampionSyncService;
  let version = '16.23.1';
  const fetchedLangs: string[] = [];

  const riot = {
    fetchLatestVersion: () => Promise.resolve(version),
    fetchChampions: (_version: string, lang: string) => {
      fetchedLangs.push(lang);

      return Promise.resolve([champion(lang)]);
    },
  } as unknown as RiotApiService;

  const universe = {
    fetchSlugs: () => Promise.resolve(['ahri', 'norra']),
    fetchChampion: () =>
      Promise.resolve({
        'associated-faction-slug': 'ionia',
        races: [{ slug: 'vastaya' }],
        roles: [{ slug: 'mage' }, { slug: 'assassin' }],
      }),
  } as unknown as UniverseApiService;

  const counts = async () => {
    const one = async (table: string) =>
      Number((await db.dataSource.query<{ n: string }[]>(`SELECT count(*) AS n FROM "${db.schema}"."${table}"`))[0].n);

    return {
      champion: await one('champion'),
      championTr: await one('champion_translation'),
      skin: await one('skin'),
      skinTr: await one('skin_translation'),
      chroma: await one('chroma'),
      chromaTr: await one('chroma_translation'),
      spell: await one('spell'),
      spellTr: await one('spell_translation'),
    };
  };

  beforeAll(async () => {
    db = await createTestSchema();

    const championRepository = new ChampionRepository(db.dataSource.getRepository(ChampionEntity));
    const versionRepository = new VersionRepository(db.dataSource.getRepository(VersionEntity));

    sync = new ChampionSyncService(riot, universe, championRepository, versionRepository, db.dataSource);

    const module = await Test.createTestingModule({
      controllers: [ChampionController],
      providers: [{ provide: ChampionManager, useValue: new ChampionManager(championRepository) }, WinstonLogger],
    })
      .useMocker((token) => (token === WinstonLogger ? { log: jest.fn(), error: jest.fn() } : undefined))
      .compile();

    app = module.createNestApplication();
    app.useGlobalPipes(validationPipeApp);
    await app.init();
  }, 120_000);

  afterAll(async () => {
    await app?.close();
    await db?.drop();
  });

  it('importe les cinq langues : un texte par langue et par entité, structure commune une fois', async () => {
    expect(await sync.update()).toBe(1);

    expect(fetchedLangs.sort()).toEqual(LOCALES.map((locale) => DATA_DRAGON_LANG[locale]).sort());
    expect(await counts()).toEqual({
      champion: 1,
      championTr: 5,
      skin: 2,
      skinTr: 10,
      chroma: 1,
      chromaTr: 5,
      spell: 5,
      spellTr: 25,
    });
  });

  it('est idempotent : une version à jour (toutes langues) ne refait rien', async () => {
    fetchedLangs.length = 0;

    expect(await sync.update()).toBe(0);
    expect(fetchedLangs).toEqual([]);
  });

  it('une nouvelle version met à jour les textes sans doublon ni écrasement des prix, lignes, vidéos', async () => {
    const em = db.dataSource.manager;
    const saved = await em.findOneByOrFail(ChampionEntity, { key: 103 });

    await em.update(ChampionEntity, saved.id, { priceRP: 4800, lanes: ['mid'] });
    await em.update(SkinEntity, { championId: saved.id, num: 1 }, { price: 1820, video: 'https://youtu.be/abc' });

    version = '16.24.1';
    fetchedLangs.length = 0;

    expect(await sync.update()).toBe(1);
    expect(fetchedLangs).toHaveLength(5);
    expect((await counts()).championTr).toBe(5);
    expect((await counts()).spellTr).toBe(25);

    const after = await em.findOneByOrFail(ChampionEntity, { key: 103 });
    const skin = await em.findOneByOrFail(SkinEntity, { championId: saved.id, num: 1 });

    expect(after).toMatchObject({ id: saved.id, priceRP: 4800, lanes: ['mid'] });
    expect(after.avatar).toContain('16.24.1');
    expect(skin).toMatchObject({ price: 1820, video: 'https://youtu.be/abc' });
  });

  it('reprend les langues manquantes d’une version interrompue sans retélécharger les autres', async () => {
    const versionRepo = db.dataSource.getRepository(VersionEntity);
    const latest = await versionRepo.findOneOrFail({ where: { name: '16.24.1' } });

    await versionRepo.update(latest.id!, { locales: ['fr', 'en'] as never });
    fetchedLangs.length = 0;

    await sync.update();

    expect(fetchedLangs.sort()).toEqual(['de_DE', 'es_ES', 'it_IT']);
    expect((await versionRepo.findOneByOrFail({ id: latest.id })).locales).toEqual(['fr', 'en', 'es', 'it', 'de']);
  });

  it('range régions, peuples et classes (page Univers), sans toucher au reste, fiche inconnue ignorée', async () => {
    const logs: string[] = [];

    await db.dataSource.query(`UPDATE "${db.schema}"."champion" SET "lanes" = '["mid"]'`);

    expect(await sync.updateUniverse((line) => logs.push(line))).toBe(1);
    expect(logs.some((line) => line.includes('norra'))).toBe(true);

    const [row] = await db.dataSource.query<
      { regions: string[]; races: string[]; classes: string[]; lanes: string[] }[]
    >(`SELECT "regions", "races", "classes", "lanes" FROM "${db.schema}"."champion" WHERE "key" = 103`);

    expect(row).toEqual({ regions: ['ionia'], races: ['vastaya'], classes: ['mage', 'assassin'], lanes: ['mid'] });
  });

  describe('GET /champions', () => {
    const http = () => request(app.getHttpServer() as App);
    const get = async (path: string) => {
      const response = await http().get(path);

      return { status: response.status, body: response.body as Body };
    };

    it('rend la fiche dans chacune des cinq langues, avec la même forme', async () => {
      for (const [lang, dd] of LOCALES.map((l) => [l, DATA_DRAGON_LANG[l]])) {
        const { body, status } = await get(`/champions/103?lang=${lang}`);

        expect(status).toBe(200);
        expect(body).toMatchObject({
          key: 103,
          name: `Ahri (${dd})`,
          title: `titre ${dd}`,
          blurb: `blurb ${dd}`,
          lore: `lore ${dd}`,
          allyTips: [`allié ${dd}`],
          enemyTips: [`ennemi ${dd}`],
        });
        expect(body).not.toHaveProperty('translations');
        expect(body.skins!.map((skin) => skin.name)).toEqual([`default ${dd}`, `Dynastie ${dd}`]);
        expect(body.skins![1].chromas![0].name).toBe(`Dynastie rubis ${dd}`);
        expect(body.spells).toHaveLength(5);
        expect(body.spells!.find((spell) => spell.slot === 'passive')).toMatchObject({
          slot: 'passive',
          name: `Passif ${dd}`,
          description: `desc passif ${dd}`,
        });
        expect(body.info).toMatchObject({ attack: 3 });
      }
    });

    it('sans ?lang, rend le français', async () => {
      const { body } = await get('/champions/103');

      expect(body.name).toBe('Ahri (fr_FR)');
    });

    it('le catalogue suit la langue et ne contient pas les textes longs', async () => {
      const response = await http().get('/champions?lang=de');
      const { status } = response;
      const list = response.body as Body[];

      expect(status).toBe(200);
      expect(list).toHaveLength(1);
      expect(list[0]).toMatchObject({ key: 103, name: 'Ahri (de_DE)', title: 'titre de_DE', lanes: ['mid'] });
      expect(list[0]).not.toHaveProperty('lore');
      expect(list[0]).not.toHaveProperty('translations');
    });

    it('refuse proprement une langue inconnue (400, jamais 500)', async () => {
      expect((await http().get('/champions?lang=xx')).status).toBe(400);
      expect((await http().get('/champions/103?lang=fr_FR')).status).toBe(400);
    });

    it('rend le français quand une traduction manque', async () => {
      await db.dataSource.query(`DELETE FROM "${db.schema}"."champion_translation" WHERE "locale" = 'it'`);

      const { body } = await get('/champions/103?lang=it');

      expect(body.name).toBe('Ahri (fr_FR)');
    });
  });
});

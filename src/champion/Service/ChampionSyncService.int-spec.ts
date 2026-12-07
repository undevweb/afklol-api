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
import { ItemManager } from '../Manager/ItemManager';
import { ItemRepository } from '../Database/Repository/ItemRepository';
import { ItemEntity } from '../Database/Entity/ItemEntity';
import { ItemController } from '../Api/Controller/ItemController';
import { ChampionSyncService } from './ChampionSyncService';
import { RiotApiService, RiotChampionData, RiotItemData } from './RiotApiService';
import { CommunityDragonService } from './CommunityDragonService';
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
  stats: { hp: 590, hpperlevel: 104, attackspeed: 0.668, attackspeedperlevel: 2.2 },
  skins: [
    { id: '103000', num: 0, name: `default ${lang}` },
    { id: '103001', num: 1, name: `Dynastie ${lang}` },
    { id: '103086', num: 86, name: `Dynastie rubis ${lang}`, parentSkin: 1 },
  ],
  passive: { name: `Passif ${lang}`, description: `desc passif ${lang}`, image: { full: 'P.png' } },
  spells: ['Q', 'W', 'E', 'R'].map((slot) => ({
    id: `Ahri${slot}`,
    maxrank: slot === 'R' ? 3 : 5,
    tooltip: slot === 'Q' ? '<magicDamage>{{ qdamage }} magic damage</magicDamage>' : 'Utilitaire.',
    name: `${slot} ${lang}`,
    description: `desc ${slot} ${lang}`,
    image: { full: `${slot}.png` },
  })),
});

const item = (lang: string): Record<string, RiotItemData> => ({
  '3031': {
    name: `Infinity Edge ${lang}`,
    description:
      '<mainText><stats><attention>75</attention> Attack Damage<br><attention>25%</attention> Critical Strike Chance' +
      '<br><attention>30%</attention> Critical Strike Damage</stats></mainText>',
    plaintext: `plain ${lang}`,
    image: { full: '3031.png' },
    gold: { base: 725, total: 3500, sell: 2450, purchasable: true },
    tags: ['Damage'],
    from: ['1038'],
    maps: { '11': true, '12': true },
  },
  '1001': {
    name: `Boots ${lang}`,
    description: '<mainText><stats><attention>25</attention> Move Speed</stats></mainText>',
    image: { full: '1001.png' },
    gold: { base: 300, total: 300, sell: 210, purchasable: true },
    into: ['3006'],
    maps: { '11': true },
  },
  '9999': {
    name: 'ARAM only',
    description: '',
    image: { full: '9999.png' },
    gold: { base: 1, total: 1, sell: 1, purchasable: true },
    maps: { '11': false, '12': true },
  },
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
  const fetchedItemLangs: string[] = [];

  const riot = {
    fetchLatestVersion: () => Promise.resolve(version),
    fetchItems: (_version: string, lang: string) => {
      fetchedItemLangs.push(lang);

      return Promise.resolve(item(lang));
    },
    fetchChampions: (_version: string, lang: string) => {
      fetchedLangs.push(lang);

      return Promise.resolve([champion(lang)]);
    },
  } as unknown as RiotApiService;

  const ahriFile = {
    'Characters/Ahri/CharacterRecords/Root': { damagePerLevelModifiable: { baseValue: 3 } },
    'Characters/Ahri/Spells/AhriQAbility/AhriQ': {
      mSpell: {
        DataValues: [
          { name: 'BaseDamage', values: [0, 40, 65, 90, 115, 140, 165] },
          { name: 'APRatio', values: [0, 0.45, 0.45, 0.45, 0.45, 0.45, 0.45] },
        ],
        mSpellCalculations: {
          QDamage: {
            mFormulaParts: [
              { mDataValue: 'BaseDamage', __type: 'NamedDataValueCalculationPart' },
              { mDataValue: 'APRatio', __type: 'StatByNamedDataValueCalculationPart' },
            ],
            __type: 'GameCalculation',
          },
        },
      },
    },
  };
  const communityDragonFetches: string[] = [];
  const communityDragon = {
    fetchCharacter: (_version: string, apiName: string) => {
      communityDragonFetches.push(apiName);

      return apiName === 'ahri' ? Promise.resolve(ahriFile) : Promise.reject(new Error('indisponible'));
    },
  } as unknown as CommunityDragonService;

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

    const itemRepository = new ItemRepository(db.dataSource.getRepository(ItemEntity));

    sync = new ChampionSyncService(
      riot,
      universe,
      communityDragon,
      championRepository,
      versionRepository,
      db.dataSource,
    );

    const module = await Test.createTestingModule({
      controllers: [ChampionController, ItemController],
      providers: [
        { provide: ChampionManager, useValue: new ChampionManager(championRepository) },
        { provide: ItemManager, useValue: new ItemManager(itemRepository) },
        WinstonLogger,
      ],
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

  it('importe les objets de la Faille (carte 11 seulement) dans les cinq langues, stats lues en anglais', async () => {
    expect(fetchedItemLangs.sort()).toEqual(['de_DE', 'en_US', 'es_ES', 'fr_FR', 'it_IT']);

    const rows = await db.dataSource.query<{ key: number; stats: Record<string, number>; from: number[] }[]>(
      `SELECT "key", "stats", "buildsFrom" AS "from" FROM "${db.schema}"."item" ORDER BY "key"`,
    );

    expect(rows.map((row) => row.key)).toEqual([1001, 3031]);
    expect(rows[1].stats).toEqual({ attackDamage: 75, critChance: 25, critDamage: 30 });
    expect(rows[1].from).toEqual([1038]);
    expect(
      Number(
        (await db.dataSource.query<{ n: string }[]>(`SELECT count(*) AS n FROM "${db.schema}"."item_translation"`))[0]
          .n,
      ),
    ).toBe(10);
  });

  it('range les stats de base du champion', async () => {
    const [row] = await db.dataSource.query<{ stats: Record<string, number> }[]>(
      `SELECT "stats" FROM "${db.schema}"."champion" WHERE "key" = 103`,
    );

    expect(row.stats).toMatchObject({ hp: 590, hpperlevel: 104, attackspeed: 0.668, mp: 0, attackdamageperlevel: 3 });
  });

  it('range les dégâts des sorts (CommunityDragon) : un bloc pour le Q, null pour les sorts sans dégâts', async () => {
    const rows = await db.dataSource.query<{ slot: string; damage: unknown }[]>(
      `SELECT "slot", "damage" FROM "${db.schema}"."spell" WHERE "slot" <> 'passive' ORDER BY "slot"`,
    );

    expect(rows.find((row) => row.slot === 'Q')?.damage).toEqual({
      maxRank: 5,
      components: [
        {
          id: 'QDamage',
          type: 'magic',
          terms: [
            { stat: null, values: [40, 65, 90, 115, 140] },
            { stat: 'ap', values: [0.45, 0.45, 0.45, 0.45, 0.45] },
          ],
        },
      ],
    });
    expect(rows.filter((row) => row.damage === null).map((row) => row.slot)).toEqual(['E', 'R', 'W']);
  });

  it('est idempotent : une version à jour (toutes langues) ne refait rien', async () => {
    fetchedLangs.length = 0;
    fetchedItemLangs.length = 0;

    expect(await sync.update()).toBe(0);
    expect(fetchedLangs).toEqual([]);
    expect(fetchedItemLangs).toEqual([]);
  });

  it('une version déjà importée rattrape objets et stats sans retélécharger les champions', async () => {
    const versionRepo = db.dataSource.getRepository(VersionEntity);
    const latest = await versionRepo.findOneOrFail({ where: { name: '16.23.1' } });

    await versionRepo.update(latest.id!, {
      itemLocales: ['fr'] as never,
      statsImported: false,
      communityDragonImported: false,
    });
    await db.dataSource.query(`UPDATE "${db.schema}"."champion" SET "stats" = NULL`);
    fetchedLangs.length = 0;
    fetchedItemLangs.length = 0;
    communityDragonFetches.length = 0;

    await sync.update();

    expect(fetchedLangs).toEqual(['en_US']);
    expect(communityDragonFetches).toEqual(['ahri']);
    expect(fetchedItemLangs.sort()).toEqual(['de_DE', 'en_US', 'es_ES', 'it_IT']);
    expect((await db.dataSource.query<{ n: string }[]>(`SELECT count(*) AS n FROM "${db.schema}"."item"`))[0].n).toBe(
      '2',
    );
    expect(
      (await db.dataSource.query<{ stats: unknown }[]>(`SELECT "stats" FROM "${db.schema}"."champion"`))[0].stats,
    ).toMatchObject({ hp: 590, attackdamageperlevel: 3 });
  });

  it('ne refait pas CommunityDragon quand la version est à jour', async () => {
    communityDragonFetches.length = 0;

    await sync.update();

    expect(communityDragonFetches).toEqual([]);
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

    it('la fiche porte les stats de base', async () => {
      const { body } = await get('/champions/103');

      expect(body).toMatchObject({ stats: { hp: 590, hpperlevel: 104 } });
    });

    it('GET /items rend les objets de la Faille dans la langue demandée, triés par nom', async () => {
      const response = await http().get('/items?lang=en');
      const list = response.body as { key: number; name: string; gold: unknown; from: number[]; stats: unknown }[];

      expect(response.status).toBe(200);
      expect(list.map((entry) => entry.name)).toEqual(['Boots en_US', 'Infinity Edge en_US']);
      expect(list[1]).toMatchObject({
        key: 3031,
        gold: { base: 725, total: 3500, sell: 2450 },
        from: [1038],
        stats: { attackDamage: 75 },
        purchasable: true,
      });
      expect(list[1]).not.toHaveProperty('translations');
      expect((await http().get('/items?lang=xx')).status).toBe(400);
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

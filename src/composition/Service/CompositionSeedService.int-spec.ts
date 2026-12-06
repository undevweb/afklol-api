import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import type { App } from 'supertest/types';
import { createTestSchema, TestSchema } from '../../../test/helpers/pgTestSchema';
import { validationPipeApp } from '../../app/Api/Validation/validationPipeApp';
import { ChampionEntity } from '../../champion/Database/Entity/ChampionEntity';
import { ChampionTranslationEntity } from '../../champion/Database/Entity/ChampionTranslationEntity';
import { ChampionRepository } from '../../champion/Database/Repository/ChampionRepository';
import { LocaleEnum } from '../../champion/Enum/LocaleEnum';
import { AdminCompositionController } from '../Api/Controller/Admin/AdminCompositionController';
import { CompositionController } from '../Api/Controller/CompositionController';
import { CompositionEntity } from '../Database/Entity/CompositionEntity';
import { CompositionRepository } from '../Database/Repository/CompositionRepository';
import { DEFAULT_COMPOSITIONS } from '../Function/defaultCompositions';
import { CompositionManager } from '../Manager/CompositionManager';
import { CompositionSeedService } from './CompositionSeedService';

interface PublicComposition {
  slug: string;
  theme: string;
  name: string;
  plan: string;
  strengths: string[];
  members: { role: string; key: number; name: string; avatar: string }[];
  translations?: unknown;
}

describe('compositions : import et routes (Postgres réel)', () => {
  let db: TestSchema;
  let app: INestApplication;
  let seed: CompositionSeedService;

  const http = () => request(app.getHttpServer() as App);
  const list = async (query = ''): Promise<PublicComposition[]> =>
    (await http().get(`/compositions${query}`)).body as PublicComposition[];

  beforeAll(async () => {
    db = await createTestSchema();

    // Un champion par identifiant cité dans les compositions : clé 1000 + rang, nom « Nom (fr) » / « Nom (en) ».
    const ids = [...new Set(DEFAULT_COMPOSITIONS.flatMap((composition) => Object.values(composition.picks)))];

    for (const [index, id] of ids.entries()) {
      await db.dataSource.getRepository(ChampionEntity).save(
        Object.assign(new ChampionEntity(), {
          key: 1000 + index,
          avatar: `https://example.test/img/champion/${id}.png`,
          translations: [LocaleEnum.FR, LocaleEnum.EN].map((locale) =>
            Object.assign(new ChampionTranslationEntity(), {
              locale,
              name: `${id} (${locale})`,
              title: 't',
              blurb: 'b',
              lore: 'l',
              allyTips: [],
              enemyTips: [],
            }),
          ),
        }),
      );
    }

    const repository = new CompositionRepository(db.dataSource.getRepository(CompositionEntity));
    const championRepository = new ChampionRepository(db.dataSource.getRepository(ChampionEntity));
    const manager = new CompositionManager(repository, championRepository);

    seed = new CompositionSeedService(db.dataSource);

    const module = await Test.createTestingModule({
      controllers: [CompositionController, AdminCompositionController],
      providers: [{ provide: CompositionManager, useValue: manager }],
    }).compile();

    app = module.createNestApplication();
    app.useGlobalPipes(validationPipeApp);
    await app.init();
  }, 120_000);

  afterAll(async () => {
    await app?.close();
    await db?.drop();
  });

  it('refuse de s’exécuter sans champion en base', async () => {
    const empty = await createTestSchema();

    try {
      await expect(new CompositionSeedService(empty.dataSource).seed()).rejects.toThrow('Aucun champion');
    } finally {
      await empty.drop();
    }
  });

  it('insère toutes les compositions, puis ne fait rien au second passage', async () => {
    expect(await seed.seed()).toBe(DEFAULT_COMPOSITIONS.length);
    expect(await seed.seed()).toBe(0);
    expect(await list()).toHaveLength(DEFAULT_COMPOSITIONS.length);
  });

  it('GET /compositions : textes dans la langue demandée, cinq champions dans l’ordre des postes', async () => {
    const french = (await list()).find((composition) => composition.slug === 'team-yordle')!;

    expect(french.name).toBe('Team Yordle');
    expect(french.members.map((member) => member.role)).toEqual(['top', 'jungle', 'mid', 'bottom', 'support']);
    expect(french.members.map((member) => member.name)).toEqual(
      ['kled', 'poppy', 'veigar', 'tristana', 'lulu'].map((id) => `${id} (fr)`),
    );
    expect(french.members[0].avatar).toContain('kled.png');
    expect(french).not.toHaveProperty('translations');

    const english = (await list('?lang=en')).find((composition) => composition.slug === 'team-yordle')!;

    expect(english.plan).toMatch(/^Five tiny champions/);
    expect(english.members[0].name).toBe('kled (en)');

    for (const [lang, start] of [
      ['es', 'Cinco campeones'],
      ['it', 'Cinque piccoli'],
      ['de', 'Fünf winzige'],
    ]) {
      const found = (await list(`?lang=${lang}`)).find((c) => c.slug === 'team-yordle')!;

      expect(found.plan.startsWith(start)).toBe(true);
    }
  });

  it('complète les langues manquantes d’une composition existante sans toucher à ses textes', async () => {
    const repository = db.dataSource.getRepository(CompositionEntity);
    const yordle = (await repository.findOne({ where: { slug: 'team-yordle' }, relations: { translations: true } }))!;

    yordle.translations = yordle
      .translations!.filter((translation) => translation.locale !== LocaleEnum.DE)
      .map((translation) =>
        Object.assign(translation, translation.locale === LocaleEnum.FR ? { name: 'Modifié' } : {}),
      );
    await repository.save(yordle);

    expect(await seed.seed()).toBe(0);
    expect((await list()).find((c) => c.slug === 'team-yordle')!.name).toBe('Modifié');
    expect((await list('?lang=de')).find((c) => c.slug === 'team-yordle')!.plan).toMatch(/^Fünf winzige/);
  });

  it('filtre par région ou peuple et refuse un filtre ou une langue invalides', async () => {
    expect((await list('?theme=noxus')).map((composition) => composition.slug)).toEqual(['team-noxus']);
    expect(await list('?theme=inconnu')).toEqual([]);
    expect((await http().get('/compositions?theme=A%20B')).status).toBe(400);
    expect((await http().get('/compositions?lang=xx')).status).toBe(400);
  });

  describe('administration', () => {
    const adminList = async () =>
      (await http().get('/admin/compositions')).body as (PublicComposition & {
        id: string;
        published: boolean;
        picks: Record<string, number>;
      })[];

    it('dépublie une composition (elle quitte la liste publique, pas celle de l’administration)', async () => {
      const noxus = (await adminList()).find((composition) => composition.slug === 'team-noxus')!;

      expect((await http().put(`/admin/compositions/${noxus.id}`).send({ published: false })).status).toBe(200);
      expect((await list()).some((composition) => composition.slug === 'team-noxus')).toBe(false);
      expect((await adminList()).find((composition) => composition.slug === 'team-noxus')!.published).toBe(false);
    });

    it('modifie le choix de champions et un texte sans toucher aux autres langues', async () => {
      const demacia = (await adminList()).find((composition) => composition.slug === 'team-demacia')!;
      const lulu = demacia.picks.support;
      const yordle = (await adminList()).find((composition) => composition.slug === 'team-yordle')!;

      const response = await http()
        .put(`/admin/compositions/${demacia.id}`)
        .send({
          picks: { ...demacia.picks, top: yordle.picks.top },
          translations: [
            { locale: 'fr', name: 'Demacia !', plan: 'Nouveau plan', strengths: ['a'], weaknesses: ['b'] },
          ],
        });

      expect(response.status).toBe(200);

      const french = (await list()).find((composition) => composition.slug === 'team-demacia')!;
      const english = (await list('?lang=en')).find((composition) => composition.slug === 'team-demacia')!;

      expect(french).toMatchObject({ name: 'Demacia !', plan: 'Nouveau plan', strengths: ['a'] });
      expect(french.members[0].key).toBe(yordle.picks.top);
      expect(french.members[4].key).toBe(lulu);
      expect(english.name).toBe('Team Demacia');
    });

    it('refuse un choix invalide (400, rien d’enregistré)', async () => {
      const demacia = (await adminList()).find((composition) => composition.slug === 'team-demacia')!;
      const put = (body: object) => http().put(`/admin/compositions/${demacia.id}`).send(body);

      expect(((await put({ picks: { top: 987654 } })).body as { message: string }).message).toBe(
        'COMPOSITION_CHAMPION_UNKNOWN',
      );
      expect(
        ((await put({ picks: { top: demacia.picks.mid, mid: demacia.picks.mid } })).body as { message: string })
          .message,
      ).toBe('COMPOSITION_CHAMPION_DUPLICATED');
      expect(((await put({ picks: { coach: 1000 } })).body as { message: string }).message).toBe(
        'COMPOSITION_ROLE_UNKNOWN',
      );
      expect(
        (await put({ translations: [{ locale: 'xx', name: 'a', plan: 'b', strengths: [], weaknesses: [] }] })).status,
      ).toBe(400);
      expect((await put({ order: -1 })).status).toBe(400);
      expect((await http().put('/admin/compositions/pas-un-uuid').send({})).status).toBe(400);
      expect((await adminList()).find((composition) => composition.slug === 'team-demacia')!.picks).not.toHaveProperty(
        'coach',
      );
    });
  });
});

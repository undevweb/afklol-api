import { LocaleEnum } from '../Enum/LocaleEnum';
import { ChampionInterface } from '../Interface/ChampionInterface';
import { localesToLoad, localizeChampion, pickTranslation, sortByName } from './championLocalizer';

const champion: ChampionInterface = {
  id: 'c1',
  key: 103,
  avatar: 'a.png',
  lanes: ['mid'],
  translations: [
    { locale: LocaleEnum.FR, name: 'Ahri', title: 'la Renarde', blurb: 'fr', lore: 'histoire', allyTips: ['a'] },
    { locale: LocaleEnum.EN, name: 'Ahri', title: 'the Nine-Tailed Fox', blurb: 'en', lore: 'story', allyTips: ['x'] },
  ],
  skins: [
    {
      num: 1,
      translations: [
        { locale: LocaleEnum.FR, name: 'Ahri Dynastie' },
        { locale: LocaleEnum.EN, name: 'Dynasty Ahri' },
      ],
      chromas: [{ num: 86, translations: [{ locale: LocaleEnum.FR, name: 'Rubis' }] }],
    },
  ],
  spells: [
    {
      slot: 'Q' as never,
      translations: [
        { locale: LocaleEnum.FR, name: 'Orbe', description: 'd-fr' },
        { locale: LocaleEnum.EN, name: 'Orb', description: 'd-en' },
      ],
    },
  ],
};

describe('localizeChampion', () => {
  it('aplatit les textes dans la langue demandée et garde les champs communs', () => {
    const result = localizeChampion(champion, LocaleEnum.EN);

    expect(result).toMatchObject({
      key: 103,
      lanes: ['mid'],
      name: 'Ahri',
      title: 'the Nine-Tailed Fox',
      lore: 'story',
    });
    expect(result.allyTips).toEqual(['x']);
    expect(result.enemyTips).toEqual([]);
    expect(result.skins?.[0].name).toBe('Dynasty Ahri');
    expect(result.spells?.[0]).toMatchObject({ name: 'Orb', description: 'd-en' });
    expect(result).not.toHaveProperty('translations');
    expect(result.skins?.[0]).not.toHaveProperty('translations');
  });

  it('retombe sur le français quand une traduction manque (variante sans traduction anglaise)', () => {
    expect(localizeChampion(champion, LocaleEnum.EN).skins?.[0].chromas?.[0].name).toBe('Rubis');
  });

  it('ne rend aucun texte d’une autre langue quand ni la langue ni le français n’existent', () => {
    const result = localizeChampion({ ...champion, translations: [champion.translations![1]] }, LocaleEnum.DE);

    expect(result.name).toBeUndefined();
  });

  it('ne fabrique pas de textes longs pour un élément de catalogue (sans blurb)', () => {
    const result = localizeChampion(
      { key: 1, translations: [{ locale: LocaleEnum.FR, name: 'Ahri', title: 't' }] },
      LocaleEnum.FR,
    );

    expect(result).toEqual({ key: 1, name: 'Ahri', title: 't' });
  });
});

describe('autres fonctions', () => {
  it('pickTranslation préfère la langue demandée', () => {
    expect(pickTranslation(champion.translations, LocaleEnum.FR)?.title).toBe('la Renarde');
  });

  it('localesToLoad ajoute le français en secours, une seule fois', () => {
    expect(localesToLoad(LocaleEnum.FR)).toEqual(['fr']);
    expect(localesToLoad(LocaleEnum.DE)).toEqual(['de', 'fr']);
  });

  it('sortByName suit les règles de la langue', () => {
    const names = sortByName([{ name: 'Zed' }, { name: 'Élise' }, { name: 'Ahri' }], LocaleEnum.FR).map((i) => i.name);

    expect(names).toEqual(['Ahri', 'Élise', 'Zed']);
  });
});

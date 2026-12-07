import { LocaleEnum } from '../Enum/LocaleEnum';
import { RiotChampionData } from '../Service/RiotApiService';
import { championStatsFromRiot } from './championStatsMapper';
import { championFromRiot, championTranslationFromRiot, skinsFromRiot, spellsFromRiot } from './championMapper';

const data = {
  id: 'Ahri',
  key: '103',
  name: 'Ahri',
  title: 'the Nine-Tailed Fox',
  blurb: 'blurb',
  lore: 'lore',
  allytips: ['a1'],
  enemytips: ['e1'],
  skins: [
    { id: '103000', num: 0, name: 'default' },
    { id: '103001', num: 1, name: 'Dynasty Ahri' },
    { id: '103086', num: 86, name: 'Dynasty Ahri (Ruby)', parentSkin: 1 },
    { id: '103087', num: 87, name: 'Dynasty Ahri (Sapphire)', parentSkin: 1 },
  ],
  passive: { name: 'Essence Theft', description: 'passive text', image: { full: 'P.png' } },
  spells: ['Q', 'W', 'E', 'R'].map((slot) => ({
    name: `Spell ${slot}`,
    description: `text ${slot}`,
    image: { full: `${slot}.png` },
  })),
} as unknown as RiotChampionData;

describe('championFromRiot', () => {
  it('ne garde que les champs communs à toutes les langues', () => {
    expect(championFromRiot(data, '16.23.1')).toEqual({
      key: 103,
      avatar: 'https://ddragon.leagueoflegends.com/cdn/16.23.1/img/champion/Ahri.png',
      stats: expect.objectContaining({ hp: 0 }) as unknown,
    });
  });
});

describe('championTranslationFromRiot', () => {
  it('porte les textes dans la langue donnée', () => {
    expect(championTranslationFromRiot(data, LocaleEnum.EN)).toEqual({
      locale: 'en',
      name: 'Ahri',
      title: 'the Nine-Tailed Fox',
      blurb: 'blurb',
      lore: 'lore',
      allyTips: ['a1'],
      enemyTips: ['e1'],
    });
  });
});

describe('skinsFromRiot', () => {
  it('range les chromas sous le skin dont ils sont la couleur, noms dans la langue donnée', () => {
    const skins = skinsFromRiot(data, LocaleEnum.DE);

    expect(skins.map((skin) => skin.num)).toEqual([0, 1]);
    expect(skins[0].chromas).toEqual([]);
    expect(skins[1].translations).toEqual([{ locale: 'de', name: 'Dynasty Ahri' }]);
    expect(skins[1].chromas).toEqual([
      { key: 103086, num: 86, translations: [{ locale: 'de', name: 'Dynasty Ahri (Ruby)' }] },
      { key: 103087, num: 87, translations: [{ locale: 'de', name: 'Dynasty Ahri (Sapphire)' }] },
    ]);
    expect(skins[1]).not.toHaveProperty('name');
  });
});

describe('spellsFromRiot', () => {
  it('rend cinq sorts dont les textes sont dans la langue donnée et le reste commun', () => {
    const spells = spellsFromRiot(data, '16.23.1', LocaleEnum.IT);

    expect(spells.map((spell) => spell.slot)).toEqual(['passive', 'Q', 'W', 'E', 'R']);
    expect(spells[0].translations).toEqual([{ locale: 'it', name: 'Essence Theft', description: 'passive text' }]);
    expect(spells[1].image).toContain('/img/spell/Q.png');
    expect(spells[1]).not.toHaveProperty('name');
  });
});

describe('championStatsFromRiot', () => {
  it('ne garde que les vingt stats de base', () => {
    const stats = championStatsFromRiot({
      ...data,
      stats: { hp: 590, hpperlevel: 104, attackspeed: 0.668, attackspeedperlevel: 2.2, extra: 1 },
    });

    expect(Object.keys(stats)).toHaveLength(20);
    expect(stats).toMatchObject({ hp: 590, hpperlevel: 104, attackspeed: 0.668, mp: 0 });
    expect(stats).not.toHaveProperty('extra');
  });
});

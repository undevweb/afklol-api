import { affiliationFromUniverse, ddragonIdFromAvatar, ddragonIdFromSlug, YORDLE_IDS } from './universeMapper';

describe('universeMapper', () => {
  it('lit l’identifiant Data Dragon dans l’avatar', () => {
    expect(ddragonIdFromAvatar('https://ddragon.leagueoflegends.com/cdn/16.1.1/img/champion/DrMundo.png')).toBe(
      'drmundo',
    );
    expect(ddragonIdFromAvatar('')).toBe('');
  });

  it('corrige l’adresse Univers qui diffère de l’identifiant Data Dragon', () => {
    expect(ddragonIdFromSlug('renataglasc')).toBe('renata');
    expect(ddragonIdFromSlug('ahri')).toBe('ahri');
  });

  it('range région, peuple et classes ; « unaffiliated » n’est pas une région', () => {
    expect(
      affiliationFromUniverse(
        {
          'associated-faction-slug': 'ionia',
          races: [{ slug: 'vastaya' }],
          roles: [{ slug: 'mage' }, { slug: 'assassin' }],
        },
        'ahri',
      ),
    ).toEqual({ regions: ['ionia'], races: ['vastaya'], classes: ['mage', 'assassin'] });

    expect(affiliationFromUniverse({ 'associated-faction-slug': 'unaffiliated' }, 'zilean')).toEqual({
      regions: [],
      races: [],
      classes: [],
    });
  });

  it('ajoute le peuple yordle (absent de la page Univers) sans doublon', () => {
    expect(affiliationFromUniverse({ 'associated-faction-slug': 'noxus' }, 'kled').races).toEqual(['yordle']);
    expect(affiliationFromUniverse({ races: [{ slug: 'yordle' }] }, 'kled').races).toEqual(['yordle']);
    expect(new Set(YORDLE_IDS).size).toBe(YORDLE_IDS.length);
  });
});

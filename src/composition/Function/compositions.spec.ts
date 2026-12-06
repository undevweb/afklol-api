import { LOCALES, LocaleEnum } from '../../champion/Enum/LocaleEnum';
import { ChampionInterface } from '../../champion/Interface/ChampionInterface';
import { COMPOSITION_ROLES, CompositionRoleEnum } from '../Enum/CompositionRoleEnum';
import { CompositionSeedService } from '../Service/CompositionSeedService';
import { localizeComposition } from './compositionLocalizer';
import { DEFAULT_COMPOSITIONS } from './defaultCompositions';
import { allTextsOf } from './defaultCompositionTexts';
import { picksErrors } from './validatePicks';

describe('compositions par défaut', () => {
  it('ont un slug et un thème uniques, un champion par poste, jamais deux fois le même', () => {
    expect(new Set(DEFAULT_COMPOSITIONS.map((c) => c.slug)).size).toBe(DEFAULT_COMPOSITIONS.length);
    expect(new Set(DEFAULT_COMPOSITIONS.map((c) => c.theme)).size).toBe(DEFAULT_COMPOSITIONS.length);

    for (const composition of DEFAULT_COMPOSITIONS) {
      const picked = COMPOSITION_ROLES.map((role) => composition.picks[role]);

      expect(picked.every(Boolean)).toBe(true);
      expect(new Set(picked).size).toBe(5);
    }
  });

  it('ont tous leurs textes dans les cinq langues', () => {
    for (const composition of DEFAULT_COMPOSITIONS) {
      for (const locale of LOCALES) {
        const text = allTextsOf(composition)[locale];

        expect(text?.name).toBeTruthy();
        expect(text?.plan.length).toBeGreaterThan(40);
        expect(text?.strengths.length).toBeGreaterThanOrEqual(2);
        expect(text?.weaknesses.length).toBeGreaterThanOrEqual(2);
      }
    }
  });

  it('se résolvent en clés Riot, et signalent un champion absent', () => {
    const keys = new Map<string, number>();

    COMPOSITION_ROLES.forEach((role, index) => keys.set(DEFAULT_COMPOSITIONS[0].picks[role], index + 1));

    expect(CompositionSeedService.resolvePicks(DEFAULT_COMPOSITIONS[0], keys)).toEqual({
      top: 1,
      jungle: 2,
      mid: 3,
      bottom: 4,
      support: 5,
    });

    keys.delete(DEFAULT_COMPOSITIONS[0].picks[CompositionRoleEnum.MID]);

    expect(() => CompositionSeedService.resolvePicks(DEFAULT_COMPOSITIONS[0], keys)).toThrow('absent de la base');
  });
});

describe('picksErrors', () => {
  it('accepte un choix valide et un choix partiel', () => {
    expect(picksErrors({ top: 1, jungle: 2, mid: 3, bottom: 4, support: 5 })).toEqual([]);
    expect(picksErrors({ top: 1 })).toEqual([]);
  });

  it('refuse un poste inconnu, une clé invalide, un doublon, un champion inconnu et une forme fausse', () => {
    expect(picksErrors({ coach: 1 })).toEqual(['COMPOSITION_ROLE_UNKNOWN']);
    expect(picksErrors({ top: '1' })).toEqual(['COMPOSITION_PICK_INVALID']);
    expect(picksErrors({ top: 0 })).toEqual(['COMPOSITION_PICK_INVALID']);
    expect(picksErrors({ top: 1, mid: 1 })).toEqual(['COMPOSITION_CHAMPION_DUPLICATED']);
    expect(picksErrors({ top: 1, mid: 2 }, new Set([1]))).toEqual(['COMPOSITION_CHAMPION_UNKNOWN']);
    expect(picksErrors([1, 2])).toEqual(['COMPOSITION_PICKS_INVALID']);
    expect(picksErrors(null)).toEqual(['COMPOSITION_PICKS_INVALID']);
  });
});

describe('localizeComposition', () => {
  const champions: ChampionInterface[] = [
    {
      key: 1,
      avatar: 'a.png',
      translations: [
        { locale: LocaleEnum.FR, name: 'Garen' },
        { locale: LocaleEnum.EN, name: 'Garen EN' },
      ],
    },
    { key: 2, avatar: 'b.png', translations: [{ locale: LocaleEnum.FR, name: 'Lux' }] },
  ];
  const composition = {
    slug: 'team-x',
    picks: { support: 2, top: 1, mid: 99 },
    translations: [
      { locale: LocaleEnum.FR, name: 'Équipe', plan: 'plan', strengths: ['fort'], weaknesses: ['faible'] },
      { locale: LocaleEnum.EN, name: 'Team', plan: 'plan en', strengths: [], weaknesses: [] },
    ],
  };

  it('range les champions dans l’ordre des postes, écarte un champion inconnu et aplatit les textes', () => {
    const result = localizeComposition(composition, champions, LocaleEnum.EN);

    expect(result.name).toBe('Team');
    expect(result.plan).toBe('plan en');
    expect(result).not.toHaveProperty('translations');
    expect(result).not.toHaveProperty('picks');
    expect(result.members).toEqual([
      { role: 'top', key: 1, name: 'Garen EN', avatar: 'a.png' },
      { role: 'support', key: 2, name: 'Lux', avatar: 'b.png' },
    ]);
  });

  it('retombe sur le français quand la langue manque', () => {
    expect(localizeComposition(composition, champions, LocaleEnum.DE).name).toBe('Équipe');
  });
});

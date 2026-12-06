import { LocaleEnum } from '../Enum/LocaleEnum';
import { mergeTranslation } from './translationMerger';

type Text = { locale?: LocaleEnum; name?: string };

describe('mergeTranslation', () => {
  it('ajoute une langue absente sans toucher aux autres', () => {
    const fr: Text = { locale: LocaleEnum.FR, name: 'Ahri' };
    const merged = mergeTranslation<Text>([fr], { locale: LocaleEnum.EN, name: 'Ahri EN' }, () => ({}));

    expect(merged).toEqual([fr, { locale: 'en', name: 'Ahri EN' }]);
    expect(merged[0]).toBe(fr);
  });

  it('met à jour la langue existante (même objet, donc même ligne en base) au lieu d’en créer une seconde', () => {
    const fr: Text = { locale: LocaleEnum.FR, name: 'ancien' };
    const merged = mergeTranslation<Text>([fr], { locale: LocaleEnum.FR, name: 'nouveau' }, () => ({}));

    expect(merged).toHaveLength(1);
    expect(merged[0]).toBe(fr);
    expect(fr.name).toBe('nouveau');
  });

  it('part d’une liste absente', () => {
    expect(mergeTranslation<Text>(undefined, { locale: LocaleEnum.DE, name: 'x' }, () => ({}))).toEqual([
      { locale: 'de', name: 'x' },
    ]);
  });
});

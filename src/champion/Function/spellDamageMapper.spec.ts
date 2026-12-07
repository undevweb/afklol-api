import { SPELL_FIXTURES } from './spellDamageFixtures';
import { spellDamageFromCommunityDragon } from './spellDamageMapper';

const read = (id: string) => {
  const { apiName, spell, file } = SPELL_FIXTURES[id];

  return spellDamageFromCommunityDragon(file, apiName, spell);
};

describe('spellDamageFromCommunityDragon', () => {
  it('Aatrox Q : base + ratio d’AD total par rang (rang 0 de Riot ignoré), formule modifiée du bord', () => {
    const { damage } = read('AatroxQ');

    expect(damage?.maxRank).toBe(5);
    expect(damage?.components[0]).toEqual({
      id: 'QDamage',
      type: 'physical',
      terms: [
        { stat: null, values: [10, 25, 40, 55, 70] },
        { stat: 'ad', values: [0.6, 0.675, 0.75, 0.825, 0.9] },
      ],
    });
    expect(damage?.components[0]).not.toHaveProperty('variantOf');
    expect(damage?.components[1].id).toBe('QEdgeDamage');
    expect(damage?.components[1].variantOf).toBe('QDamage');
    expect(damage?.components[1].terms[0].values).toEqual([17.5, 43.75, 70, 96.25, 122.5]);
  });

  it('pas de variantOf quand la composante dont elle dérive n’est pas conservée', () => {
    const { apiName, file, spell } = SPELL_FIXTURES.AatroxQ;
    const { damage } = spellDamageFromCommunityDragon(file, apiName, {
      ...spell,
      tooltip: '<physicalDamage>{{ qedgedamage }}</physicalDamage>',
    });

    expect(damage?.components.map((component) => component.id)).toEqual(['QEdgeDamage']);
    expect(damage?.components[0]).not.toHaveProperty('variantOf');
  });

  it('Annie Q : le ratio d’AP sans stat explicite est de l’AP, dégâts magiques', () => {
    expect(read('AnnieQ').damage).toEqual({
      maxRank: 5,
      components: [
        {
          id: 'TotalDamage',
          type: 'magic',
          terms: [
            { stat: null, values: [80, 125, 170, 215, 260] },
            { stat: 'ap', values: [0.8, 0.8, 0.8, 0.8, 0.8] },
          ],
        },
      ],
    });
  });

  it('Garen E : dégâts par coup et nombre de coups ; le bloc de bonus en pourcentage est journalisé', () => {
    const { damage, reasons } = read('GarenE');

    expect(damage?.components).toHaveLength(1);
    expect(damage?.components[0]).toMatchObject({ id: 'TotalDamage', type: 'physical', hits: 7 });
    expect(damage?.components[0].terms[1]).toEqual({ stat: 'ad', values: [0.4, 0.43, 0.46, 0.49, 0.52] });
    expect(reasons).toEqual(['variable composée « nearestenemybonus*100 »']);
  });

  it('Darius R : trois rangs, dégâts bruts, bonus d’AD (formule 2) et formule modifiée par un multiplicateur', () => {
    const { damage } = read('DariusExecute');

    expect(damage?.maxRank).toBe(3);
    expect(damage?.components.map((component) => [component.id, component.type])).toEqual([
      ['Damage', 'true'],
      ['MaximumDamage', 'true'],
    ]);
    expect(damage?.components[0].terms).toEqual([
      { stat: null, values: [125, 250, 375] },
      { stat: 'bonusAd', values: [0.75, 0.75, 0.75] },
    ]);
    expect(damage?.components[1].variantOf).toBe('Damage');
    expect(damage?.components[1].terms).toEqual([
      { stat: null, values: [250, 500, 750] },
      { stat: 'bonusAd', values: [1.5, 1.5, 1.5] },
    ]);
  });

  it('Malphite E : ratio d’armure', () => {
    expect(read('Landslide').damage?.components[0].terms.map((term) => term.stat)).toContain('armor');
  });

  it('Jinx Q : un ratio sans base ni niveau, pas de coups inventés', () => {
    const { damage } = read('JinxQ');

    expect(damage?.components[0].terms).toEqual([{ stat: 'ad', values: [1.1, 1.1, 1.1, 1.1, 1.1] }]);
    expect(damage?.components[0]).not.toHaveProperty('hits');
  });

  it('Ekko W : un pourcentage de la vie manquante de la cible n’est pas calculé à moitié', () => {
    const { damage, reasons } = read('EkkoW');

    expect(damage).toBeNull();
    expect(reasons).toEqual(['formule affichée en pourcentage ou modifiée']);
  });

  it('Kaisa Q : dégâts par missile (base, bonus d’AD, AP) ; la variable de formule inconnue est journalisée', () => {
    const { damage, reasons } = read('KaisaQ');

    expect(damage?.components).toEqual([
      {
        id: 'TotalIndividualMissileDamage',
        type: 'physical',
        terms: [
          { stat: null, values: [40, 55, 70, 85, 100] },
          { stat: 'bonusAd', values: [0.55, 0.55, 0.55, 0.55, 0.55] },
          { stat: 'ap', values: [0.2, 0.2, 0.2, 0.2, 0.2] },
        ],
      },
    ]);
    expect(reasons).toEqual(['variable composée « f11.1 »']);
  });

  it('rend null avec « sort introuvable » si le fichier n’a pas le sort', () => {
    expect(spellDamageFromCommunityDragon({}, 'x', { id: 'XQ', tooltip: '', maxrank: 5 })).toEqual({
      damage: null,
      reasons: ['sort introuvable'],
    });
    expect(spellDamageFromCommunityDragon(null, 'x', { id: 'XQ', tooltip: '', maxrank: 5 }).damage).toBeNull();
  });

  it('ne lit que les balises de dégâts : sans balise, null sans raison', () => {
    const { apiName, file, spell } = SPELL_FIXTURES.AnnieQ;

    expect(
      spellDamageFromCommunityDragon(file, apiName, { ...spell, tooltip: 'Annie lance {{ totaldamage }}.' }),
    ).toEqual({ damage: null, reasons: [] });
  });

  it('une variable inconnue dans une balise écarte la balise entière', () => {
    const { apiName, file, spell } = SPELL_FIXTURES.AnnieQ;
    const result = spellDamageFromCommunityDragon(file, apiName, {
      ...spell,
      tooltip: '<magicDamage>{{ totaldamage }} + {{ inconnue }}</magicDamage>',
    });

    expect(result.damage).toBeNull();
    expect(result.reasons).toEqual(['valeur « inconnue » introuvable']);
  });
});

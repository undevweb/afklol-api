import { attackDamagePerLevelFromCommunityDragon, communityDragonPatch } from './communityDragonMapper';

const file = {
  '{0079971f}': { ObjectName: 'autre' },
  'Characters/Aatrox/CharacterRecords/Root': { damagePerLevelModifiable: { baseValue: 5, __type: 'ModifiableFloat' } },
};

describe('attackDamagePerLevelFromCommunityDragon', () => {
  it("lit la valeur de l'enregistrement racine, sans tenir compte de la casse", () => {
    expect(attackDamagePerLevelFromCommunityDragon(file, 'aatrox')).toBe(5);
    expect(attackDamagePerLevelFromCommunityDragon(file, 'Aatrox')).toBe(5);
  });

  it('rend null si le champion, la valeur ou le fichier manquent', () => {
    expect(attackDamagePerLevelFromCommunityDragon(file, 'darius')).toBeNull();
    expect(attackDamagePerLevelFromCommunityDragon({ 'Characters/X/CharacterRecords/Root': {} }, 'x')).toBeNull();
    expect(attackDamagePerLevelFromCommunityDragon(null, 'x')).toBeNull();
    expect(attackDamagePerLevelFromCommunityDragon('texte', 'x')).toBeNull();
  });
});

describe('communityDragonPatch', () => {
  it('garde majeur.mineur', () => {
    expect(communityDragonPatch('16.23.1')).toBe('16.23');
  });
});

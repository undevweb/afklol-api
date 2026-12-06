import { PlatformEnum } from '../Enum/PlatformEnum';
import { candidateTags, defaultTagOf, MAX_TAG_GUESSES, parseGameName } from './riotIdGuess';

describe('riotIdGuess', () => {
  it('donne le tag par défaut de chaque serveur', () => {
    expect(defaultTagOf(PlatformEnum.EUW1)).toBe('EUW');
    expect(defaultTagOf(PlatformEnum.NA1)).toBe('NA1');
    expect(defaultTagOf(PlatformEnum.KR)).toBe('KR1');
  });

  it('ne produit que des tags acceptés par parseRiotId (2 à 5 caractères)', () => {
    for (const platform of Object.values(PlatformEnum)) {
      for (const tag of candidateTags(platform, [])) {
        expect(tag.length).toBeGreaterThanOrEqual(2);
        expect(tag.length).toBeLessThanOrEqual(5);
      }
    }
  });

  it("met d'abord les tags connus, sans doublon, plafonnés", () => {
    expect(candidateTags(PlatformEnum.EUW1, ['0001', 'euw'])).toEqual(['0001', 'euw', 'EUW1', 'EUWE']);
    expect(candidateTags(PlatformEnum.EUW1, ['a1', 'a2', 'a3', 'a4', 'a5'])).toHaveLength(MAX_TAG_GUESSES);
    expect(candidateTags(PlatformEnum.EUW1, [])[0]).toBe('EUW');
  });

  it('reconnaît un pseudo seul', () => {
    expect(parseGameName('  Faker ')).toBe('Faker');
    expect(parseGameName('Faker#KR1')).toBeNull();
    expect(parseGameName('ab')).toBeNull();
    expect(parseGameName('a'.repeat(17))).toBeNull();
  });
});

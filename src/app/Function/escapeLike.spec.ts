import { escapeLike } from './escapeLike';

describe('escapeLike', () => {
  it('laisse un texte ordinaire intact', () => {
    expect(escapeLike('marie#1234')).toBe('marie#1234');
    expect(escapeLike('')).toBe('');
  });

  it('neutralise les jokers % et _', () => {
    expect(escapeLike('100%')).toBe('100!%');
    expect(escapeLike('a_b')).toBe('a!_b');
    expect(escapeLike('%_%')).toBe('!%!_!%');
  });

  it('neutralise aussi le caractère d’échappement lui-même', () => {
    expect(escapeLike('wow!')).toBe('wow!!');
    expect(escapeLike('!%')).toBe('!!!%');
  });

  it('ne touche pas aux autres caractères spéciaux', () => {
    expect(escapeLike("l'été \\ [a]")).toBe("l'été \\ [a]");
  });
});

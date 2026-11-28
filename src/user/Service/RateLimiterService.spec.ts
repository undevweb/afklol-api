import { RateLimiterService } from './RateLimiterService';

const MINUTE = 60_000;

describe('RateLimiterService', () => {
  let limiter: RateLimiterService;

  beforeEach(() => {
    limiter = new RateLimiterService();
  });

  it('laisse passer jusqu’à la limite, puis refuse', () => {
    expect([1, 2, 3].map((i) => limiter.consume('k', 3, MINUTE, i))).toEqual([true, true, true]);
    expect(limiter.consume('k', 3, MINUTE, 4)).toBe(false);
  });

  it('un passage refusé ne prolonge pas le blocage', () => {
    limiter.consume('k', 1, MINUTE, 0);

    expect(limiter.consume('k', 1, MINUTE, 30_000)).toBe(false);
    expect(limiter.consume('k', 1, MINUTE, 30_000 + MINUTE - 1)).toBe(true);
  });

  it('libère les passages sortis de la fenêtre', () => {
    limiter.consume('k', 1, MINUTE, 0);

    expect(limiter.consume('k', 1, MINUTE, MINUTE - 1)).toBe(false);
    expect(limiter.consume('k', 1, MINUTE, MINUTE)).toBe(true);
  });

  it('suit chaque clé séparément', () => {
    limiter.consume('a', 1, MINUTE, 0);

    expect(limiter.consume('a', 1, MINUTE, 1)).toBe(false);
    expect(limiter.consume('b', 1, MINUTE, 1)).toBe(true);
  });

  it('isBlocked ne compte rien', () => {
    expect(limiter.isBlocked('k', 1, MINUTE, 0)).toBe(false);
    expect(limiter.isBlocked('k', 1, MINUTE, 0)).toBe(false);

    limiter.consume('k', 1, MINUTE, 0);

    expect(limiter.isBlocked('k', 1, MINUTE, 1)).toBe(true);
    expect(limiter.isBlocked('k', 1, MINUTE, MINUTE)).toBe(false);
  });

  it('reset oublie la clé', () => {
    limiter.consume('k', 1, MINUTE, 0);
    limiter.reset('k');

    expect(limiter.consume('k', 1, MINUTE, 1)).toBe(true);
  });

  it('le balayage ne détruit pas une clé à longue fenêtre à cause d’une clé à fenêtre courte', () => {
    limiter.consume('longue', 1, 15 * MINUTE, 0);

    // De quoi dépasser le seuil de balayage avec des clés à fenêtre d'une minute, bien après la première minute.
    for (let i = 0; i < 5_001; i += 1) {
      limiter.consume(`courte-${i}`, 1, MINUTE, 2 * MINUTE);
    }

    expect(limiter.isBlocked('longue', 1, 15 * MINUTE, 2 * MINUTE)).toBe(true);
  });
});

import { RiotRateLimiterService } from './RiotRateLimiterService';

function clock() {
  let time = 0;
  const sleeps: number[] = [];

  return {
    now: () => time,
    sleeps,
    sleep: (ms: number) => {
      sleeps.push(ms);
      time += ms;

      return Promise.resolve();
    },
  };
}

describe('RiotRateLimiterService', () => {
  it('laisse passer jusqu’à la limite sans attendre', async () => {
    const c = clock();
    const limiter = new RiotRateLimiterService([{ count: 3, windowMs: 1000 }], c.now, c.sleep);

    await Promise.all([limiter.acquire(), limiter.acquire(), limiter.acquire()]);

    expect(c.sleeps).toEqual([]);
  });

  it('attend la fin de la fenêtre au-delà de la limite', async () => {
    const c = clock();
    const limiter = new RiotRateLimiterService([{ count: 2, windowMs: 1000 }], c.now, c.sleep);

    await Promise.all([limiter.acquire(), limiter.acquire(), limiter.acquire()]);

    expect(c.now()).toBe(1000);
  });

  it('respecte la plus stricte des fenêtres', async () => {
    const c = clock();
    const limiter = new RiotRateLimiterService(
      [
        { count: 10, windowMs: 1000 },
        { count: 2, windowMs: 10_000 },
      ],
      c.now,
      c.sleep,
    );

    await Promise.all([limiter.acquire(), limiter.acquire(), limiter.acquire()]);

    expect(c.now()).toBe(10_000);
  });

  it('se met en pause sur demande (Retry-After)', async () => {
    const c = clock();
    const limiter = new RiotRateLimiterService([{ count: 10, windowMs: 1000 }], c.now, c.sleep);

    limiter.pause(5000);

    expect(limiter.retryAfterSeconds).toBe(5);
    await limiter.acquire();
    expect(c.now()).toBe(5000);
    expect(limiter.retryAfterSeconds).toBe(0);
  });

  it('compte les appels en attente', async () => {
    const c = clock();
    const limiter = new RiotRateLimiterService([{ count: 1, windowMs: 1000 }], c.now, c.sleep);
    const all = Promise.all([limiter.acquire(), limiter.acquire()]);

    expect(limiter.pending).toBe(2);
    await all;
    expect(limiter.pending).toBe(0);
  });
});

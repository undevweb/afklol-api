export interface RateWindow {
  /** Nombre d'appels permis... */
  count: number;
  /** ...par fenêtre de cette durée (ms). */
  windowMs: number;
}

/** Plus d'appels que ça en attente : on refuse plutôt que d'empiler (la réponse arriverait trop tard). */
export const MAX_QUEUE = 60;

/**
 * Espace les appels vers Riot pour rester sous les limites de la clé (fenêtres glissantes) et se met en pause
 * quand Riot répond 429 (`Retry-After`). File d'attente en ordre d'arrivée.
 */
export class RiotRateLimiterService {
  private readonly calls: number[] = [];
  private pausedUntil = 0;
  private tail: Promise<void> = Promise.resolve();
  private waiting = 0;

  constructor(
    private readonly windows: RateWindow[],
    private readonly now: () => number = Date.now,
    private readonly sleep: (ms: number) => Promise<void> = (ms) => new Promise((resolve) => setTimeout(resolve, ms)),
  ) {}

  /** Le nombre d'appels qui attendent leur tour. */
  get pending(): number {
    return this.waiting;
  }

  /** Les secondes qu'il faudrait attendre pour passer maintenant (0 si libre). */
  get retryAfterSeconds(): number {
    return Math.ceil(this.delay() / 1000);
  }

  /** Riot a demandé d'attendre : plus aucun appel avant ce délai. */
  pause(ms: number): void {
    this.pausedUntil = Math.max(this.pausedUntil, this.now() + ms);
  }

  /** Rend la main quand un appel est permis, et le compte. À appeler juste avant chaque requête. */
  acquire(): Promise<void> {
    this.waiting++;
    const turn = this.tail.then(async () => {
      for (let wait = this.delay(); wait > 0; wait = this.delay()) {
        await this.sleep(wait);
      }

      this.calls.push(this.now());
      this.waiting--;
    });

    this.tail = turn.catch(() => undefined);

    return turn;
  }

  private delay(): number {
    const now = this.now();
    const longest = Math.max(...this.windows.map((window) => window.windowMs));

    while (this.calls.length > 0 && this.calls[0] <= now - longest) {
      this.calls.shift();
    }

    let wait = Math.max(0, this.pausedUntil - now);

    for (const { count, windowMs } of this.windows) {
      const inWindow = this.calls.filter((time) => time > now - windowMs);

      if (inWindow.length >= count) {
        wait = Math.max(wait, inWindow[inWindow.length - count] + windowMs - now);
      }
    }

    return wait;
  }
}

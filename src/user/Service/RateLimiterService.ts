import { Injectable } from '@nestjs/common';

/** Au-delà de ce nombre de clés suivies, on balaie les entrées périmées (la table ne grossit pas indéfiniment). */
const SWEEP_THRESHOLD = 5_000;

interface Entry {
  times: number[];
  /** La fenêtre de cette clé : chaque clé a la sienne (15 minutes pour une connexion, 1 minute pour un courrier...). */
  windowMs: number;
}

/**
 * Compte des passages par clé sur une fenêtre glissante, **en mémoire** (une seule instance de l'API tourne ; un
 * redémarrage remet tout à zéro). Sert à freiner l'essai de mots de passe, l'envoi de courriers à une adresse et la
 * création de comptes en série ; ce n'est pas un pare-feu.
 *
 * Les clés sont choisies par l'appelant : un identifiant ou une adresse e-mail plutôt qu'une adresse IP, qui
 * derrière le proxy de l'hébergeur serait la même pour tout le monde (voir `TRUST_PROXY`).
 */
@Injectable()
export class RateLimiterService {
  private readonly entries = new Map<string, Entry>();

  /** Compte ce passage et dit s'il est permis : au plus `limit` passages dans les `windowMs` dernières ms. */
  consume(key: string, limit: number, windowMs: number, now: number = Date.now()): boolean {
    const times = this.recent(key, windowMs, now);
    const allowed = times.length < limit;

    if (allowed) {
      times.push(now);
    }

    this.entries.set(key, { times, windowMs });
    this.sweep(now);

    return allowed;
  }

  /** Le quota est-il épuisé ? (Ne compte rien.) */
  isBlocked(key: string, limit: number, windowMs: number, now: number = Date.now()): boolean {
    return this.recent(key, windowMs, now).length >= limit;
  }

  /** Oublie une clé (ex. après une connexion réussie). */
  reset(key: string): void {
    this.entries.delete(key);
  }

  private recent(key: string, windowMs: number, now: number): number[] {
    return (this.entries.get(key)?.times ?? []).filter((at) => now - at < windowMs);
  }

  private sweep(now: number): void {
    if (this.entries.size < SWEEP_THRESHOLD) {
      return;
    }

    for (const [key, entry] of this.entries) {
      if (entry.times.every((at) => now - at >= entry.windowMs)) {
        this.entries.delete(key);
      }
    }
  }
}

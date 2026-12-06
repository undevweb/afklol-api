export interface RiotCacheInterface {
  id?: string;
  key?: string;
  payload?: unknown;
  /** Null : ne périme jamais (une partie terminée ne change plus). */
  expiresAt?: Date | null;
  createdAt?: Date;
}

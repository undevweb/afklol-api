import { ChromaInterface } from './ChromaInterface';
import { SkinTranslationInterface } from './SkinTranslationInterface';

export interface SkinInterface {
  id?: string;
  key?: number;
  /** Numéro du skin dans Data Dragon : c'est ce que les chromas appellent `parentSkin`. */
  num?: number;
  name?: string;
  splashart?: string;
  video?: string | null;
  price?: number | null;
  championId?: string;
  chromas?: ChromaInterface[];
  translations?: SkinTranslationInterface[];
}

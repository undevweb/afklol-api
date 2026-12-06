import { ChromaTranslationInterface } from './ChromaTranslationInterface';

export interface ChromaInterface {
  id?: string;
  key?: number;
  name?: string;
  /** Numéro de la variante dans Data Dragon (comme `num` d'un skin). */
  num?: number;
  skinId?: string;
  translations?: ChromaTranslationInterface[];
}

import { CompositionKindEnum, CompositionRoleEnum } from '../Enum/CompositionRoleEnum';
import { CompositionTranslationInterface } from './CompositionTranslationInterface';

/** Un champion de la composition, à son poste (réponse publique). */
export interface CompositionMemberInterface {
  role: CompositionRoleEnum;
  /** Clé Riot du champion : sert d'adresse (`/champions/<key>`). */
  key: number;
  name?: string;
  avatar?: string;
}

export interface CompositionInterface {
  id?: string;
  slug?: string;
  kind?: CompositionKindEnum;
  /** Identifiant de la région (`noxus`) ou du peuple (`yordle`) : sert de filtre. */
  theme?: string;
  order?: number;
  published?: boolean;
  /** Un champion (clé Riot) par poste ; un poste peut manquer. */
  picks?: Partial<Record<CompositionRoleEnum, number>>;
  name?: string;
  plan?: string;
  strengths?: string[];
  weaknesses?: string[];
  members?: CompositionMemberInterface[];
  translations?: CompositionTranslationInterface[];
}

/** Ce que l'administration peut modifier (le DTO de la route l'implémente). */
export type CompositionUpdateInterface = Pick<CompositionInterface, 'published' | 'order' | 'picks' | 'translations'>;

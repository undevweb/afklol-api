import { EntityManager } from 'typeorm';

/**
 * Une étape de la suppression d'un compte, fournie par un domaine (abonnement, fichiers, historique...).
 *
 * - `beforeErase` : effets extérieurs à la base (résilier un abonnement chez le prestataire...). Lancée AVANT toute
 *   suppression ; si elle échoue, **rien n'est supprimé** (laisser un abonnement vivant continuerait de prélever
 *   quelqu'un qui n'a plus accès à rien). Doit pouvoir être rejouée sans effet de bord.
 * - `erase` : vide ce que le domaine possède et que la cascade de la base n'atteint pas. Elle tourne dans LA
 *   transaction de la suppression : un échec annule tout.
 *
 * Ce que la base efface seule (clés étrangères `ON DELETE CASCADE` vers `user`) n'a pas besoin d'étape. Un test relit
 * le schéma : une table rattachée à un utilisateur sans cascade ni étape fait échouer la CI.
 */
export interface AccountErasureStep {
  /** Pour les journaux et les messages d'erreur. */
  name: string;
  beforeErase?(userId: string): Promise<void>;
  erase?(manager: EntityManager, userId: string): Promise<void>;
}

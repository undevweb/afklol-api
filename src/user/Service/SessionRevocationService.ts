import { Injectable, Logger } from '@nestjs/common';
import { RefreshTokenRepository } from '../Database/Repository/RefreshTokenRepository';

/** Ce qu'il faut faire quand les sessions d'un joueur sont fermées (couper ses connexions temps réel, par exemple). */
export type SessionsRevokedListener = (userId: string) => void;

/**
 * Ferme les sessions d'un joueur — déconnexion, mot de passe réinitialisé, compte repris par le vrai titulaire de son
 * adresse, compte supprimé — et prévient ceux qui l'écoutent.
 *
 * Les requêtes HTTP revérifient le jeton à chaque appel, mais une connexion WebSocket n'est vérifiée qu'à son
 * ouverture : sans ce signal, une connexion temps réel dont on vient de fermer les sessions resterait ouverte au nom
 * du joueur. Une passerelle s'abonne ici (`onRevoked`) ; le module `user` n'a pas à la connaître.
 *
 * La rotation des jetons à chaque connexion (`TokenService.generateTokens`) n'en est pas une : le joueur est toujours
 * là.
 */
@Injectable()
export class SessionRevocationService {
  private readonly logger = new Logger(SessionRevocationService.name);
  private readonly listeners = new Set<SessionsRevokedListener>();

  constructor(private readonly refreshTokenRepository: RefreshTokenRepository) {}

  /** Ferme en base toutes les sessions du joueur, puis prévient. Un identifiant vide ne ferme rien. */
  async revokeAll(userId: string): Promise<void> {
    if (!userId) {
      return;
    }

    await this.refreshTokenRepository.revokeAllToken(userId);
    this.notify(userId);
  }

  /** Prévient seulement, quand les sessions sont déjà parties (compte supprimé avec toutes ses données). */
  notify(userId: string): void {
    for (const listener of this.listeners) {
      try {
        listener(userId);
      } catch (error) {
        // Un abonné en échec ne doit ni empêcher les autres d'être prévenus, ni faire échouer la fermeture des
        // sessions.
        this.logger.error(`Abonné à la fermeture des sessions en échec : ${String(error)}`);
      }
    }
  }

  /** S'abonne ; la fonction rendue désabonne. */
  onRevoked(listener: SessionsRevokedListener): () => void {
    this.listeners.add(listener);

    return () => this.listeners.delete(listener);
  }
}

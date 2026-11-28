import { Injectable } from '@nestjs/common';
import { ItemNotFoundException } from '../../app/Api/Exception/ItemNotFoundException';
import type { SocialConnectResult } from '../Manager/AbstractSocialNetworkManager';
import { UserInterface } from '../Interface/UserInterface';

/** Ce que sait faire chaque fournisseur de connexion (Google, Discord...), vu des routes qui n'en connaissent aucun. */
export interface SocialProviderHandler {
  readonly provider: string;
  /** Les identifiants de l'application chez le fournisseur sont-ils renseignés sur ce serveur ? */
  isConfigured(): boolean;
  connect(code: string, codeVerifier?: string): Promise<SocialConnectResult>;
  link(userId: string, code: string, codeVerifier?: string): Promise<UserInterface>;
}

/**
 * Le carnet des fournisseurs de connexion : chacun s'y inscrit au démarrage, et les routes `/auth/:provider/connect` et
 * `/me/social-networks/:provider/link` s'adressent à celui que nomme l'adresse. Ajouter un fournisseur ne demande donc
 * aucune nouvelle route.
 */
@Injectable()
export class SocialProviderRegistryService {
  private readonly handlers = new Map<string, SocialProviderHandler>();

  register(handler: SocialProviderHandler): void {
    this.handlers.set(handler.provider, handler);
  }

  /** Le fournisseur de ce nom ; 404 s'il n'existe pas (une adresse inventée ne doit rien déclencher). */
  get(provider: string): SocialProviderHandler {
    const handler = this.handlers.get(provider);

    if (!handler) {
      throw new ItemNotFoundException();
    }

    return handler;
  }

  providers(): string[] {
    return [...this.handlers.keys()].sort();
  }
}

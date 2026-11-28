import { Injectable } from '@nestjs/common';
import { AccountErasureStep } from '../Interface/AccountErasureStep';

/**
 * Le carnet des étapes de suppression de compte. Un domaine y inscrit la sienne au démarrage (`onModuleInit`) :
 * `account/` ne dépend d'aucun domaine métier, c'est le domaine qui dépend de `account/`.
 */
@Injectable()
export class AccountErasureRegistryService {
  private readonly registered: AccountErasureStep[] = [];

  register(step: AccountErasureStep): void {
    if (this.registered.some((existing) => existing.name === step.name)) {
      throw new Error(`Étape de suppression de compte déjà inscrite : ${step.name}`);
    }

    this.registered.push(step);
  }

  steps(): readonly AccountErasureStep[] {
    return this.registered;
  }
}

import { RolesEnum } from '../user/Enum/RolesEnum';
import type { RoleRepository } from '../user/Database/Repository/RoleRepository';

/**
 * Même règle que `database.providers.ts` : `synchronize` est coupé (donc les migrations font foi) dès que l'un des
 * deux vaut `production`.
 */
export function isProductionEnvironment(environment?: string, nodeEnv?: string): boolean {
  return environment === 'production' || nodeEnv === 'production';
}

/**
 * Crée les rôles de base qui manquent (`RolesEnum`) et rend leurs noms. Les rôles sont des lignes de la table `role`,
 * pas du schéma : en développement les tables viennent de `synchronize` et aucune migration ne tourne, donc sur une
 * base neuve il n'y a aucun rôle et la commande `admin` ne trouverait pas `ADMIN`. À n'appeler **qu'hors production** :
 * là, c'est la migration des rôles de base (`docs/migrations/AddBaseRoles.example.ts`) qui les crée, pas une commande.
 */
export async function ensureBaseRoles(
  roles: Pick<RoleRepository, 'findByLabels' | 'createEntity' | 'save'>,
): Promise<string[]> {
  const wanted = Object.values(RolesEnum);
  const existing = new Set((await roles.findByLabels(wanted)).map((role) => role.label));
  const created: string[] = [];

  for (const label of wanted) {
    if (existing.has(label)) continue;

    await roles.save(roles.createEntity({ label }));
    created.push(label);
  }

  return created;
}

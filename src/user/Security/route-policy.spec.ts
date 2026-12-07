import { RequestMethod } from '@nestjs/common';
import { METHOD_METADATA, PATH_METADATA } from '@nestjs/common/constants';
import { Reflector } from '@nestjs/core';
import { readFileSync, writeFileSync } from 'fs';
import { join } from 'path';
import { AppModule } from '../../app.module';
import { IS_PUBLIC_KEY } from './PublicDecorator';
import { ROLES_KEY } from './RolesDecorator';

/**
 * Politique d'accès de l'API, route par route.
 *
 * Règle par défaut (garde globale) : tout exige un jeton valide. Une route ne devient publique qu'avec
 * `@Public()` et ne se restreint à des rôles qu'avec `@Roles(...)`.
 *
 * Ce test échoue dès qu'une route est ajoutée, supprimée ou change de niveau d'accès : il force à relire
 * la décision. Après relecture, régénérer le fichier de référence :
 *   UPDATE_ROUTE_POLICY=1 pnpm exec jest src/user/Security/route-policy
 */
const POLICY_FILE = join(__dirname, 'route-policy.json');

/** Les seules routes ouvertes à tous, avec la raison. */
const PUBLIC_ROUTES: Record<string, string> = {
  'POST /auth/local/login': 'connexion',
  'POST /auth/local/register': 'inscription',
  'GET /auth/local/confirm/:token': 'confirmation de l’e-mail, lien reçu par courrier',
  'POST /auth/local/forgot-password': 'mot de passe oublié',
  'POST /auth/local/reset-password': 'réinitialisation, jeton reçu par courrier',
  'POST /auth/guest': 'création d’un compte invité à l’arrivée',
  'POST /auth/logout': 'déconnexion : n’efface que les cookies de l’appelant, doit marcher avec un jeton expiré',
  'POST /auth/refresh': 'renouvelle le jeton d’accès à partir du cookie de rafraîchissement',
  'GET /champions': 'catalogue des champions : le contenu du site, lisible sans compte',
  'GET /champions/:key': 'fiche d’un champion : le contenu du site, lisible sans compte',
  'GET /items': 'objets de la Faille de l’invocateur : le contenu du site, lisible sans compte',
  'GET /compositions': 'compositions amusantes : le contenu du site, lisible sans compte',
  'GET /matches/history': 'historique de parties d’un joueur LoL (Riot ID) : lisible sans compte',
  'GET /matches/static': 'noms et images Data Dragon (objets, sorts, runes) pour dessiner une partie',
  'GET /players/suggestions':
    'autocomplétion des pseudos déjà cherchés (Riot ID publics, base locale, sans appel à Riot), sans connexion',
  'GET /matches/:matchId': 'détail d’une partie publique',
  'GET /matches/:matchId/timeline': 'timeline d’une partie publique (carte animée)',
  'POST /auth/:provider/connect': 'connexion avec un fournisseur (Google, Discord, Facebook, X…)',
};

/**
 * Écritures permises à tout compte connecté (actions de l'utilisateur sur son propre compte ou ses propres données).
 * Une écriture ajoutée ici doit être une décision relue : par défaut, une écriture est réservée à un rôle.
 */
const AUTHENTICATED_WRITES: Record<string, string> = {
  'PUT /users/me': 'l’utilisateur modifie son profil',
  'DELETE /me':
    'l’utilisateur supprime son propre compte (RGPD ; tout part du jeton, mot de passe redemandé s’il en a un)',
  'POST /me/social-networks/:provider/link':
    'l’utilisateur lie un de ses comptes de connexion (tout part du jeton, la liaison exige le code du fournisseur)',
  'DELETE /me/social-networks/:provider':
    'l’utilisateur délie un de ses comptes (RGPD), à condition de garder une façon de se connecter',
  'PUT /me/email':
    'l’utilisateur change l’adresse de son compte (tout part du jeton, mot de passe redemandé s’il en a un)',
  'POST /me/email/verification': 'l’utilisateur redemande le courrier de confirmation de sa propre adresse',
};

const WRITE_METHODS = ['POST', 'PUT', 'PATCH', 'DELETE'];

/** `GET /levels/:parentId/steps` : une collection placée sous un parent de l'URL. */
const NESTED_COLLECTION = /^GET \/(?:[a-z-]+\/)*:[A-Za-z]+\/[a-z-]+$/;

type Controller = abstract new (...args: never[]) => object;

function normalizePath(...parts: unknown[]): string {
  const joined = parts
    .map((part) => (Array.isArray(part) ? (part[0] as unknown) : part))
    .filter((part): part is string => typeof part === 'string')
    .join('/');
  const path = `/${joined}`.replace(/\/+/g, '/');

  return path.length > 1 ? path.replace(/\/$/, '') : path;
}

/**
 * Tous les contrôleurs de l'application, découverts depuis `AppModule` en suivant les `imports` : un nouveau module
 * est contrôlé sans qu'on ait à l'ajouter à une liste (l'oubli laisserait ses routes hors de ce test).
 */
function collectControllers(module: unknown, seen = new Set<unknown>()): Controller[] {
  const dynamic = module as { module?: unknown; controllers?: Controller[]; imports?: unknown[] };
  const target = dynamic.module ?? module;

  if (seen.has(target)) {
    return [];
  }

  seen.add(target);

  const own = [...((Reflect.getMetadata('controllers', target as object) as Controller[] | undefined) ?? [])];
  const imports = [...((Reflect.getMetadata('imports', target as object) as unknown[] | undefined) ?? [])];

  if (dynamic.module) {
    own.push(...(dynamic.controllers ?? []));
    imports.push(...(dynamic.imports ?? []));
  }

  return [...own, ...imports.flatMap((imported) => collectControllers(imported, seen))];
}

/** `METHOD /chemin` -> niveau d'accès, lu dans les métadonnées des vrais contrôleurs. */
function discoverPolicy(): { policy: Record<string, string>; duplicates: string[]; genericNestedLists: string[] } {
  const reflector = new Reflector();
  const controllers = collectControllers(AppModule);

  const policy: Record<string, string> = {};
  const duplicates: string[] = [];
  const genericNestedLists: string[] = [];

  for (const controller of controllers) {
    const base: unknown = Reflect.getMetadata(PATH_METADATA, controller);

    for (
      let proto = controller.prototype as object;
      proto && proto !== Object.prototype;
      proto = Object.getPrototypeOf(proto) as object
    ) {
      for (const name of Object.getOwnPropertyNames(proto)) {
        const handler = (proto as Record<string, unknown>)[name];
        if (typeof handler !== 'function') continue;

        const method = Reflect.getMetadata(METHOD_METADATA, handler) as RequestMethod | undefined;
        if (method === undefined) continue;

        const route = `${RequestMethod[method]} ${normalizePath(base, Reflect.getMetadata(PATH_METADATA, handler))}`;
        const targets = [handler, controller];
        const isPublic = reflector.getAllAndOverride<boolean | undefined>(IS_PUBLIC_KEY, targets);
        const roles = reflector.getAllAndOverride<string[] | undefined>(ROLES_KEY, targets);

        const access = isPublic ? 'public' : roles?.length ? `roles: ${[...roles].sort().join(', ')}` : 'authenticated';

        if (route in policy) duplicates.push(route);
        policy[route] = access;

        // Une liste imbriquée (`/levels/:parentId/steps`) servie par le getList() générique renverrait toute la table.
        if (method === RequestMethod.GET && name === 'getList' && NESTED_COLLECTION.test(route)) {
          genericNestedLists.push(route);
        }
      }
    }
  }

  return {
    policy: Object.fromEntries(Object.entries(policy).sort(([a], [b]) => a.localeCompare(b))),
    duplicates,
    genericNestedLists,
  };
}

describe('Politique d’accès de l’API', () => {
  const { policy, duplicates, genericNestedLists } = discoverPolicy();

  it('ne déclare jamais deux fois la même route', () => {
    expect(duplicates).toEqual([]);
  });

  it('ne sert aucune liste imbriquée avec le getList() générique, qui renvoie la table entière', () => {
    // Écrire une méthode dédiée (`getListOfLevel`) qui filtre sur le parent : AppManager.getListOfParent.
    expect(genericNestedLists).toEqual([]);
  });

  it('n’ouvre à tous que les routes de la liste blanche', () => {
    const publicRoutes = Object.keys(policy).filter((route) => policy[route] === 'public');

    expect(publicRoutes.sort()).toEqual(Object.keys(PUBLIC_ROUTES).sort());
  });

  it('ne laisse qu’aux actions du joueur le droit d’écrire sans rôle particulier', () => {
    const writesOpenToAnyAccount = Object.keys(policy).filter(
      (route) => policy[route] === 'authenticated' && WRITE_METHODS.includes(route.split(' ')[0]),
    );

    expect(writesOpenToAnyAccount.sort()).toEqual(Object.keys(AUTHENTICATED_WRITES).sort());
  });

  it('réserve les scripts de maintenance, les utilisateurs et les rôles à l’administration', () => {
    const sensitive = Object.keys(policy).filter(
      (route) => /^(GET|POST|PUT|PATCH|DELETE) \/(admin|users|role)\b/.test(route) && !(route in PUBLIC_ROUTES),
    );
    const notAdminOnly = sensitive.filter(
      (route) => !policy[route].startsWith('roles:') && !route.endsWith('/me') && !route.endsWith('/profile'),
    );

    expect(notAdminOnly).toEqual([]);
  });

  it('correspond au fichier de référence relu (route-policy.json)', () => {
    if (process.env.UPDATE_ROUTE_POLICY) {
      writeFileSync(POLICY_FILE, JSON.stringify(policy, null, 2) + '\n');
    }

    const reference = JSON.parse(readFileSync(POLICY_FILE, 'utf8')) as Record<string, string>;
    const added = Object.keys(policy).filter((route) => !(route in reference));
    const removed = Object.keys(reference).filter((route) => !(route in policy));
    const changed = Object.keys(policy).filter((route) => route in reference && reference[route] !== policy[route]);

    const message = [
      ...added.map((route) => `+ ${route} -> ${policy[route]}`),
      ...removed.map((route) => `- ${route}`),
      ...changed.map((route) => `~ ${route} : ${reference[route]} -> ${policy[route]}`),
    ].join('\n');

    // En cas d'écart : relire la décision d'accès, puis UPDATE_ROUTE_POLICY=1 pour mettre à jour la référence.
    expect(message).toBe('');
  });
});

# afklol-api

API d'AFKLOL (guides et fiches de champions de League of Legends) : NestJS 11 + TypeORM/Postgres, issue de
`nestjs-kit-starter-full`. Architecture et conventions : `C:\www\UNDEVWEB\stacks\nestjs.md`. Front : `../afklol`.

Dépôt : `git@github.com:undevweb/afklol-api.git` (branches `dev` / `staging` / `main`).

Reprise de l'ancienne API Symfony/PHP (`afklol-api`, 2023) : mêmes données et mêmes routes publiques, sous
`/api/v1` au lieu de `/api`.

## Domaine `champion` (`src/champion/`)

| Route | Accès | Rôle |
|---|---|---|
| `GET /champions[?lang=]` | public | catalogue (clé, nom, titre, avatar, lignes, rotation gratuite) |
| `GET /champions/:key[?lang=]` | public | fiche : profil, 5 sorts (`spells[].slot` = `passive`/`Q`/`W`/`E`/`R`), apparences et variantes, conseils |
| `GET/PUT /admin/champions[/:id]` | ADMIN | prix (RP, essence bleue) et lignes jouables (textes en français) |
| `GET/PUT /admin/champions/:championId/skins[/:id]` | ADMIN | prix et vidéo d'une apparence |

`:key` est l'identifiant Riot du champion. Les prix, lignes et vidéos sont saisis à la main : l'import ne les écrase pas.

### Langues (fr, en, es, it, de)

`?lang=fr|en|es|it|de` (défaut `fr`) choisit la langue des textes : nom, titre, histoire et conseils du champion, noms des
apparences et des variantes, nom et description des sorts. La réponse garde la même forme dans toutes les langues
(`name`, `title`, `lore`... à plat, pas de `translations`). Une valeur inconnue est refusée en 400 (`LANG_UNKNOWN`) ; si une
traduction manque, le texte français est rendu à la place. Les routes d'administration rendent toujours le français.

**Modèle** : les données communes (clé Riot, images, prix, lignes, vidéos, rotation gratuite) restent dans `champion`, `skin`,
`chroma`, `spell` ; les textes sont dans `champion_translation`, `skin_translation`, `chroma_translation`,
`spell_translation` (une ligne par entité et par langue, clé unique `(entité, locale)` qui sert aussi d'index à la clé
étrangère). Choix d'une table par entité plutôt que d'un `jsonb` par langue : schéma typé et contraint, relations déclarées
comme partout ailleurs dans le kit, une langue de plus = des lignes de plus, sans migration de colonnes. Les codes de langue
sont dans `Enum/LocaleEnum.ts` (avec la correspondance Data Dragon : `fr_FR`, `en_US`, `es_ES`, `it_IT`, `de_DE`).

**Import depuis Riot** (commande, jamais en HTTP) :

```bash
pnpm run champions -- update   # catalogue Data Dragon dans les 5 langues ; sans effet si la version est déjà importée
pnpm run champions -- free     # rotation gratuite de la semaine ; exige RIOT_API_KEY
# serveur : docker compose exec api node dist/cli/champions.js update
```

Une version est « à jour » quand les cinq langues sont importées (`version.locales`) : un import interrompu reprend aux langues
manquantes, et rejouer `update` ne crée aucun doublon. Compter environ 175 requêtes Data Dragon par langue.

Aucune tâche planifiée n'est en place : `update` se lance à la main après un patch, `free` chaque semaine.

## Contenu du kit conservé

- `src/app/` — couche commune (contrôleur/manager/repository abstraits, pagination, filtres
  d'exceptions, intercepteur de réponse, pipe de validation à erreurs imbriquées)
- `src/database/` — provider `DATA_SOURCE` (Postgres, `synchronize` seulement en dev) + `migrations/`
  (`InitSchema`, `AddBaseRoles`)
- `src/user/`, `src/account/`, `src/mail/`, `src/cli/admin.ts` — comptes, rôles, JWT, suppression RGPD, administrateurs
- `src/google-auth/`, `discord-auth/`, `facebook-auth/`, `twitter-auth/` — fournisseurs de connexion, inactifs tant que
  leurs variables ne sont pas posées
- Swagger sur `/api`

## Développer

```bash
pnpm install
pnpm run dev            # nest start --watch, http://localhost:4000/api (PORT du .env)
pnpm run build
pnpm run lint           # sans --fix ; `pnpm run lint:fix` pour corriger
```

Contrôles avant de pousser (les mêmes tournent en CI avant tout build, voir « Contrôles (CI) ») :

```bash
pnpm run verify             # typecheck, lint:check, format:check, tests, tests d'intégration, build, check:dist
bash scripts/ci-docker.sh   # la même chose dans Docker (Linux, Node 20, Postgres vierge), si Docker tourne
```

Les tests d'intégration ont besoin d'un Postgres joignable avec les variables `DB_*` du `.env`.

Postgres + pgAdmin en local :

```bash
docker compose up -d db pgadmin    # pgadmin : localhost:8080
```

## Sécurité par défaut

`AppModule` enregistre `GLOBAL_AUTH_GUARDS` : **toute route exige un jeton valide**, une route oubliée est fermée.

- `@Public()` (`user/Security/PublicDecorator`) est la seule façon d'ouvrir une route (connexion, inscription, refresh...).
- `@Roles(RolesEnum.ADMIN)` réserve une route (ou une classe) à des rôles. Sans `@Roles`, tout compte connecté passe,
  invité compris : une écriture ouverte à tout compte doit être une action de l'utilisateur sur **ses** données.
- `user/Security/route-policy.spec.ts` relit les métadonnées de tous les contrôleurs et les compare à `route-policy.json` :
  toute route ajoutée, retirée ou dont l'accès change fait échouer le test. Après relecture de la décision :
  `UPDATE_ROUTE_POLICY=1 pnpm exec jest src/user/Security/route-policy` puis commiter le JSON. Ajoutez vos contrôleurs à
  la liste du test.
- Le pipe de validation ne saute pas les champs absents : un champ requis manquant est refusé, l'optionnel se déclare
  avec `@IsOptional()` (voir `validationPipeApp.spec.ts`).
- Une collection sous un parent (`/books/:parentId/reviews`) ne doit jamais utiliser le `getList()` générique, qui renvoie
  toute la table : `AppManager.getListOfParent` / `findOfParentOrThrow` / `assertOfParent`.

## Contrôles (CI)

`.github/workflows/deploy.yml` lance le job `test` avant `build-and-push` (`needs: test`) : rien n'est construit ni
déployé s'il échoue. `src/architecture.spec.ts` verrouille le sens des dépendances entre couches et le nommage
(`Api` → `Manager`/`Service` → `Database` → `Interface` ; `…Postdto`/`…Putdto`/`…Dto` ; entités en `…Entity.ts`). Les tests
d'intégration (`*.int-spec.ts`, `pnpm run test:integration`) tournent sur un **schéma jetable** de la base du `.env`
(`test/helpers/pgTestSchema.ts`) : toute clé étrangère doit avoir son `@Index('IDX_<table>_<colonne>')`. La dette ESLint
existante est gelée dans `eslint-suppressions.json` (`lint:prune` retire ce qui a été corrigé) ; ne jamais relancer
`--suppress-all` pour faire passer du code neuf.

## Base de données

En dev local `synchronize` crée le schéma depuis les entités. Staging/prod : migrations.

```bash
pnpm run migration:generate src/database/migrations/NomDeLaMigration
pnpm run migration:run
```

Déployé, `migration:run:prod` joue les migrations compilées (`dist/data-source.js`).
Toute dépendance importée dans le code (ex. `dotenv/config`) doit être **déclarée** dans
`package.json` : pnpm ne la trouve pas si elle n'est que transitive.

## Déployer

Push sur `staging` ou `main` : GitHub Actions construit `Dockerfile.prod`, pousse sur GHCR et
redéploie sur le VPS (voir `deploy/` et `.github/workflows/deploy.yml`).

## Fournisseurs de connexion (facultatifs)

`POST /auth/:provider/connect` (public) et `POST /me/social-networks/:provider/link` / `DELETE …/:provider`
(connecté) sont **génériques** : un fournisseur ne crée aucune route, il s'inscrit au carnet
(`SocialProviderRegistryService`) au démarrage. Un fournisseur = **un module** (`google-auth/`, `discord-auth/`,
`facebook-auth/`, `twitter-auth/`), actif seulement si ses trois variables `<NOM>_CLIENT_ID`/`_CLIENT_SECRET`/
`_REDIRECT_URI` sont renseignées (sinon `SOCIAL_PROVIDER_NOT_CONFIGURED`, 503). Application OAuth à créer chez le
fournisseur ; adresse de retour `<front>/auth/<fournisseur>/callback` (Facebook et X exigent l'URL de la politique de
confidentialité).

- **Aucune dépendance npm** : les fournisseurs n'utilisent que `fetch` (`user/Function/socialHttp.ts`). Rien à
  installer ni à retirer de `package.json`/`pnpm-lock.yaml` quand on garde ou supprime un fournisseur.
- **Retirer un fournisseur** (ex. Facebook) : supprimer `src/facebook-auth/`, sa ligne dans `src/app.module.ts`, et son
  bloc dans `src/user/Manager/SocialNetworkProviders.int-spec.ts` (le compilateur signale tout oubli). Aucune table à
  retirer : tous les fournisseurs partagent la table `social_network` (une colonne `provider` les distingue).
- **Ajouter un fournisseur** (ex. Steam) : copier `src/discord-auth/` sous le nouveau nom, adapter `…ApiService`
  (`connect` échange le code contre un jeton, `me` lit l'identifiant du compte ; `emailVerified: true` **seulement** si
  le fournisseur certifie l'adresse, sinon `false`), `this.provider = 'steam'` dans le gestionnaire, ajouter le module
  à `AppModule` et les trois variables à `.env.example`. Un fournisseur qui a besoin d'un SDK npm l'ajoute comme
  dépendance **de ce projet** (`pnpm add`), pas du kit. Steam utilise OpenID 2.0, pas OAuth 2.0 : le « code » est
  l'assertion renvoyée au retour, vérifiée par un `POST` `check_authentication` à Steam — `fetch` suffit encore.
- **Règles de sécurité à ne pas casser** (testées dans `user/Function/socialLoginDecision.spec.ts` et
  `google-auth/Manager/SocialNetworkGoogleManager.int-spec.ts`) : un compte existant n'est rapproché par adresse
  e-mail **que si le fournisseur certifie l'adresse** ; seul l'identifiant du compte chez le fournisseur est conservé
  (ni jeton d'accès, ni nom) ; on ne peut pas délier la dernière façon de se connecter.

## Administrateurs

Le premier administrateur, et les suivants, se gèrent **depuis le terminal**, jamais par une route publique ni par un
mot de passe dans un `.env` :

```bash
pnpm run admin -- create marie --email marie@example.com   # administrateur à mot de passe (saisi en masqué)
pnpm run admin -- create marie --generate                   # ou mot de passe tiré au hasard, affiché une seule fois
pnpm run admin -- promote discord:123456789012345678        # promeut un compte qui s'est déjà connecté (sans mot de passe)
pnpm run admin -- set-password marie                        # change le mot de passe (ou en donne un à un compte Discord)
pnpm run admin -- demote marie                              # retire ADMIN (jamais au dernier administrateur)
pnpm run admin -- list
```

En développement (`ENVIRONMENT`/`NODE_ENV` différents de `production`), la commande crée d'abord les rôles de base qui manquent (`RolesEnum`) : les tables viennent de `synchronize`, aucune migration ne tourne et la base neuve n'a aucun rôle. En staging/prod ce sont les migrations qui les créent (`docs/migrations/AddBaseRoles.example.ts`), jamais la commande.

Sur le serveur : `infra/scripts/admin.sh <app> <staging|prod> <commande>`. Un compte se désigne par son nom de connexion,
son e-mail (s'il est unique) ou `<fournisseur>:<identifiant>`. Le mot de passe n'est jamais un argument : saisie masquée,
ou entrée standard redirigée, ou `--generate`. Minimum 8 caractères.

Règles testées : on ne retire ni ne supprime jamais le **dernier administrateur** (409 `LAST_ADMIN`), et un
administrateur ne se rétrograde ni ne se supprime lui-même via `PUT /users/:id/roles` et `DELETE /users/:id`. Toute
application du kit **garde la connexion par mot de passe** en plus des fournisseurs (Discord, Google...) : c'est la
voie de secours et de test, et un compte lie ensuite ses fournisseurs depuis son profil (`POST /me/social-networks/:provider/link`).

`PUT /me/email` change l'adresse du compte connecté : elle est **toujours enregistrée comme non confirmée** (un
fournisseur qui certifie la même adresse reprend alors le compte, voir « Règles de sécurité »), le courrier de
confirmation est envoyé au mieux (sans SMTP, l'adresse est quand même enregistrée), le mot de passe actuel est exigé
s'il y en a un, et une adresse déjà confirmée ailleurs est refusée (409).

## Suppression de compte (RGPD)

`DELETE /me` (`src/account/`) : un administrateur ne peut pas se supprimer (409), un compte à mot de passe le redonne
(400), les étapes `beforeErase` des domaines s'exécutent d'abord (si l'une échoue, **rien n'est supprimé**), puis tout
part en **une seule transaction**. La base efface seule ce qui a une clé étrangère `ON DELETE CASCADE` vers `user`.
Pour ce que la cascade n'atteint pas (fichiers sur disque, abonnement chez un prestataire…), le domaine importe
`AccountModule` et inscrit une `AccountErasureStep` dans `AccountErasureRegistryService` depuis `onModuleInit`.
Un test d'intégration relit le schéma : **une table avec `userId`/`authorId` sans cascade ni étape fait échouer la CI**.
Les dumps Postgres gardent les données jusqu'à 14/30 jours : la politique de confidentialité doit le dire.

## Google

https://console.cloud.google.com/auth/clients/create

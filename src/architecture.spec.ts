import { readdirSync, readFileSync } from 'fs';
import { dirname, join, relative, resolve, sep } from 'path';

/**
 * Règles d'architecture, relues sur tout `src/` :
 *  - le sens des dépendances entre couches : `Api` (contrôleurs, DTO) → `Manager` / `Service` → `Database` →
 *    `Interface`. Une couche interne qui remonte vers une couche externe rend le métier dépendant d'un détail de transport
 *    (validation HTTP, Swagger) ou d'une table ;
 *  - les conventions de nommage, dont certaines ne sont pas qu'esthétiques (un fichier d'entité qui ne finit pas par
 *    `Entity.ts` n'est jamais chargé : la table n'existe pas, sans erreur).
 *
 * Les tests (`*.spec.ts`) ne sont pas concernés : ils ont le droit de tout assembler.
 */

const SRC = __dirname;

/** Les dossiers qui ne doivent connaître ni les contrôleurs ni les DTO de l'API. */
const INNER_LAYERS = ['Manager', 'Service', 'Database', 'Hydrator', 'Builder', 'Function', 'Interface'];

/** Les dossiers de `Api/` réservés aux couches externes (les `DtoResponse` ne sont que des types : permis). */
const API_ONLY = ['Dto', 'Controller'];

/** Les dossiers partagés (`app/`, `user/`) ne dépendent pas d'un domaine métier. */
const SHARED_DOMAINS = ['app', 'user'];
/** Les domaines métier de l'application. `app/` et `user/` ne doivent dépendre d'aucun. */
const BUSINESS_DOMAINS = ['champion', 'match'];

interface Edge {
  from: string;
  to: string;
}

interface SourceFile {
  /** Chemin relatif à `src/`, avec des « / » et sans extension : `champion/Api/Dto/ChampionPutdto`. */
  key: string;
  content: string;
}

function sourceFiles(directory: string): string[] {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const path = join(directory, entry.name);

    if (entry.isDirectory()) {
      return sourceFiles(path);
    }

    return path.endsWith('.ts') && !path.endsWith('spec.ts') ? [path] : [];
  });
}

function toKey(file: string): string {
  return relative(SRC, file).split(sep).join('/').replace(/\.ts$/, '');
}

const files: SourceFile[] = sourceFiles(SRC).map((file) => ({ key: toKey(file), content: readFileSync(file, 'utf8') }));

function importEdges(): Edge[] {
  const importPattern = /(?:import|export)\s[^;]*?from\s+['"](\.{1,2}\/[^'"]+)['"]/g;

  return files.flatMap(({ key, content }) =>
    [...content.matchAll(importPattern)].map((match) => ({
      from: key,
      to: toKey(resolve(dirname(join(SRC, key)), match[1])),
    })),
  );
}

const exportedClasses = (content: string) =>
  [...content.matchAll(/export\s+(?:abstract\s+)?class\s+(\w+)/g)].map((match) => match[1]);

const baseName = (key: string) => key.split('/').pop() as string;

const edges = importEdges();

const describeEdges = (found: Edge[]) => found.map((edge) => `${edge.from} -> ${edge.to}`).sort();

describe('Dépendances entre couches', () => {
  it('relit bien les imports (le test ne passe pas à vide)', () => {
    expect(edges.length).toBeGreaterThan(100);
    expect(edges).toContainEqual({
      from: 'champion/Manager/ChampionManager',
      to: 'champion/Database/Repository/ChampionRepository',
    });
  });

  it('aucun manager, repository, service, hydrator ou interface n’importe un contrôleur ni un DTO d’API', () => {
    const violations = edges.filter((edge) => {
      const [, layer] = edge.from.split('/');
      const [, apiFolder, apiKind] = edge.to.split('/');

      return INNER_LAYERS.includes(layer) && apiFolder === 'Api' && API_ONLY.includes(apiKind);
    });

    expect(describeEdges(violations)).toEqual([]);
  });

  it('aucune interface n’importe une entité, un repository ni une autre couche de la base', () => {
    const violations = edges.filter(
      (edge) => edge.from.split('/')[1] === 'Interface' && edge.to.split('/')[1] === 'Database',
    );

    expect(describeEdges(violations)).toEqual([]);
  });

  it('`app/` et `user/` ne dépendent d’aucun domaine métier', () => {
    const violations = edges.filter(
      (edge) => SHARED_DOMAINS.includes(edge.from.split('/')[0]) && BUSINESS_DOMAINS.includes(edge.to.split('/')[0]),
    );

    expect(describeEdges(violations)).toEqual([]);
  });
});

/** Dossiers dont chaque fichier porte le nom de sa classe, terminé par le nom du dossier (`WordManager.ts`). */
const NAMED_AFTER_FOLDER: Array<{ pattern: RegExp; suffix: string }> = [
  { pattern: /^[^/]+\/Manager\/[^/]+$/, suffix: 'Manager' },
  { pattern: /^[^/]+\/Service\/[^/]+$/, suffix: 'Service' },
  { pattern: /^[^/]+\/Database\/Repository\/[^/]+$/, suffix: 'Repository' },
  { pattern: /^[^/]+\/Api\/Controller\/(?:[^/]+\/)*[^/]+$/, suffix: 'Controller' },
  { pattern: /^[^/]+\/Hydrator\/[^/]+$/, suffix: 'Hydrator' },
];

/** `index.ts` (barils) et `providers.ts` (fabriques) ne déclarent pas de classe du même nom. */
const isBarrel = (key: string) => ['index', 'providers'].includes(baseName(key));

/**
 * Un DTO de corps CRUD s'appelle `<Ressource>Postdto` / `<Ressource>Putdto` (convention du kit et de `nestgen`), tout
 * autre DTO `<Sujet>Dto`. Jamais `…DTO`, `…PostDto` ni `…PutDto`. Les familles `Param*` et `*Pagination` (objets de
 * requête hérités du kit) n'ont pas de suffixe.
 */
const isDtoName = (name: string) =>
  /(Postdto|Putdto)$/.test(name) ||
  (/Dto$/.test(name) && !/(Post|Put)Dto$/.test(name)) ||
  /^Param[A-Z]/.test(name) ||
  /Pagination$/.test(name);

describe('Conventions de nommage', () => {
  it('chaque fichier de Manager, Service, Repository, Controller et Hydrator porte le nom de sa classe', () => {
    const violations = files.flatMap(({ key, content }) =>
      NAMED_AFTER_FOLDER.filter(({ pattern }) => pattern.test(key) && !isBarrel(key)).flatMap(({ suffix }) => {
        const classes = exportedClasses(content);
        const problems: string[] = [];

        if (!classes.includes(baseName(key))) {
          problems.push(
            `${key} : le fichier devrait déclarer une classe « ${baseName(key)} » (trouvé : ${classes.join(', ')})`,
          );
        }

        if (!baseName(key).endsWith(suffix)) {
          problems.push(`${key} : le nom devrait se terminer par « ${suffix} »`);
        }

        return problems;
      }),
    );

    expect(violations).toEqual([]);
  });

  it('chaque classe d’Api/Dto s’appelle …Postdto, …Putdto ou …Dto (jamais …DTO, …PostDto, …PutDto)', () => {
    const violations = files
      .filter(({ key }) => /^[^/]+\/Api\/Dto\/[^/]+$/.test(key))
      .flatMap(({ key, content }) => {
        const classes = exportedClasses(content);
        const problems = classes.filter((name) => !isDtoName(name)).map((name) => `${key} : classe « ${name} »`);

        if (!classes.includes(baseName(key))) {
          problems.push(
            `${key} : le fichier devrait déclarer une classe « ${baseName(key)} » (trouvé : ${classes.join(', ')})`,
          );
        }

        return problems;
      });

    expect(violations).toEqual([]);
  });

  it('les DTO sont tous dans Api/Dto : aucun dossier Dto ailleurs', () => {
    const violations = files
      .filter(({ key }) => /(^|\/)Dto\//.test(key) && !/^[^/]+\/Api\/Dto\//.test(key))
      .map(({ key }) => key);

    expect(violations).toEqual([]);
  });

  it('chaque fichier de Database/Entity finit par Entity.ts (sinon le chargeur ne le voit pas : pas de table)', () => {
    const violations = files
      .filter(({ key }) => /^[^/]+\/Database\/Entity\//.test(key) && !baseName(key).endsWith('Entity'))
      .map(({ key }) => key);

    expect(violations).toEqual([]);
    expect(files.filter(({ key }) => /\/Database\/Entity\//.test(key)).length).toBeGreaterThan(3);
  });
});

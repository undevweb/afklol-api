import { randomBytes } from 'crypto';
import { existsSync, readFileSync } from 'fs';
import { join } from 'path';
import { DataSource, QueryRunner } from 'typeorm';

/**
 * Base de test pour les tests d'intégration (`*.int-spec.ts`, lancés par `pnpm run test:integration`).
 *
 * Chaque appel crée un **schéma jetable** dans la base Postgres du `.env` (pas une nouvelle base : le rôle local n'a
 * pas le droit CREATEDB), y fait générer toutes les tables par TypeORM à partir des entités — exactement ce que
 * l'application fait en développement — puis le supprime à la fin. Le schéma `public` n'est jamais touché.
 *
 * ⚠ Cette base est celle du développement local. Tout SQL brut écrit dans un test doit viser le schéma de test
 * (voir `withSchemaRunner`) : un `DROP TABLE` non qualifié a déjà supprimé la vraie table `level_user`.
 */

export interface TestSchema {
  dataSource: DataSource;
  schema: string;
  /** Supprime le schéma et ferme les connexions. */
  drop: () => Promise<void>;
}

const SCHEMA_NAME = /^itest_[0-9a-f]{8}$/;

/** Charge `.env` sans dépendance (`dotenv` n'est pas déclaré sur toutes les branches) ; l'environnement l'emporte. */
function loadDotEnv(): void {
  const file = join(__dirname, '../../.env');

  if (!existsSync(file)) {
    return;
  }

  for (const line of readFileSync(file, 'utf8').split(/\r?\n/)) {
    const match = /^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*?)\s*$/.exec(line);

    if (!match || line.trimStart().startsWith('#')) {
      continue;
    }

    const value = match[2].replace(/^(['"])(.*)\1$/, '$2');

    if (process.env[match[1]] === undefined) {
      process.env[match[1]] = value;
    }
  }
}

function connectionOptions() {
  return {
    host: process.env.DB_HOST ?? 'localhost',
    port: parseInt(process.env.DB_PORT ?? '5432', 10),
    username: process.env.DB_USERNAME ?? 'postgres',
    password: process.env.DB_PASSWORD ?? 'postgres',
    database: process.env.DB_DATABASE_NAME ?? 'mydb',
  };
}

function assertNotProduction(): void {
  if (process.env.ENVIRONMENT === 'production' || process.env.NODE_ENV === 'production') {
    throw new Error(
      'Les tests d’intégration créent des tables : ils ne tournent jamais sur un environnement de production.',
    );
  }
}

/** Une connexion dédiée, sans entités, le temps du `callback`. */
async function withRunner<T>(callback: (runner: QueryRunner) => Promise<T>, searchPath?: string): Promise<T> {
  const dataSource = new DataSource({ type: 'postgres', ...connectionOptions() });

  await dataSource.initialize();

  const runner = dataSource.createQueryRunner();

  try {
    await runner.connect();

    if (searchPath) {
      await runner.query(`SET search_path TO "${searchPath}"`);
    }

    return await callback(runner);
  } finally {
    await runner.release();
    await dataSource.destroy();
  }
}

/** Schéma vide et jetable (pour les tests qui créent eux-mêmes leurs tables, comme ceux des migrations). */
export async function createEmptySchema(): Promise<{ schema: string; drop: () => Promise<void> }> {
  loadDotEnv();
  assertNotProduction();

  const schema = `itest_${randomBytes(4).toString('hex')}`;

  await withRunner((runner) => runner.query(`CREATE SCHEMA "${schema}"`));

  return {
    schema,
    drop: () => withRunner((runner) => runner.query(`DROP SCHEMA IF EXISTS "${schema}" CASCADE`)).then(() => undefined),
  };
}

export async function createTestSchema(): Promise<TestSchema> {
  const empty = await createEmptySchema();
  const { schema } = empty;

  const dataSource = new DataSource({
    type: 'postgres',
    ...connectionOptions(),
    schema,
    // Motif glob : toujours des « / », y compris sous Windows.
    entities: [join(__dirname, '../../src/**/Database/Entity/**/*Entity.ts').replace(/\\/g, '/')],
    synchronize: true,
    // Les tests provoquent des erreurs SQL voulues (doublon, dépassement) : inutile de les afficher en plus des échecs.
    logging: false,
  });

  try {
    await dataSource.initialize();
  } catch (error) {
    await empty.drop();
    throw error;
  }

  return {
    dataSource,
    schema,
    drop: async () => {
      if (dataSource.isInitialized) {
        await dataSource.destroy();
      }

      await empty.drop();
    },
  };
}

/**
 * Exécute du SQL brut sur une connexion dont le `search_path` ne contient QUE le schéma de test (pour les migrations).
 *
 * Jamais `public` dans le chemin : un `DROP TABLE IF EXISTS level_user` non qualifié, lancé avant que le schéma de test
 * ait sa propre table, supprimerait celle de la base de développement (c'est arrivé). Les fonctions de `pg_catalog`
 * (dont `gen_random_uuid`) restent toujours disponibles.
 */
export async function withSchemaRunner<T>(schema: string, callback: (runner: QueryRunner) => Promise<T>): Promise<T> {
  if (!SCHEMA_NAME.test(schema)) {
    throw new Error(`Schéma de test attendu (itest_xxxxxxxx), reçu « ${schema} »`);
  }

  return withRunner(callback, schema);
}

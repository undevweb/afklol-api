import { createTestSchema, TestSchema } from '../../test/helpers/pgTestSchema';

/**
 * Clés étrangères volontairement sans index, avec la raison. Vide : PostgreSQL n'indexe pas les clés étrangères
 * (chercher les enfants d'un parent, ou supprimer un parent, parcourt alors toute la table enfant). Une entité qui
 * ajoute une relation doit aussi déclarer son `@Index('IDX_<table>_<colonne>')` et l'ajouter par migration
 * (`CREATE INDEX IF NOT EXISTS`).
 */
const UNINDEXED_FOREIGN_KEYS: { table: string; column: string; reason: string }[] = [];

describe('Index des clés étrangères (schéma généré par les entités, Postgres réel)', () => {
  let db: TestSchema;

  beforeAll(async () => {
    db = await createTestSchema();
  }, 120_000);

  afterAll(async () => {
    await db?.drop();
  });

  it('chaque clé étrangère a un index dont elle est la première colonne', async () => {
    const unindexed = await db.dataSource.query<{ tbl: string; cols: string }[]>(
      `SELECT c.conrelid::regclass::text AS tbl,
              (SELECT string_agg(a.attname, ',' ORDER BY k.ord)
                 FROM unnest(c.conkey) WITH ORDINALITY k(attnum, ord)
                 JOIN pg_attribute a ON a.attrelid = c.conrelid AND a.attnum = k.attnum) AS cols
         FROM pg_constraint c
        WHERE c.contype = 'f'
          AND c.connamespace = $1::regnamespace
          AND NOT EXISTS (
                SELECT 1 FROM pg_index i
                 WHERE i.indrelid = c.conrelid AND i.indisvalid
                   AND (string_to_array(i.indkey::text, ' ')::int[])[1:array_length(c.conkey, 1)] = c.conkey::int[]
              )
        ORDER BY 1, 2`,
      [db.schema],
    );

    const exempt = new Set(UNINDEXED_FOREIGN_KEYS.map(({ table, column }) => `${db.schema}.${table}(${column})`));
    const missing = unindexed.map(({ tbl, cols }) => `${tbl}(${cols})`).filter((key) => !exempt.has(key));

    expect(missing.map((key) => key.replace(`${db.schema}.`, ''))).toEqual([]);
  });
});

import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddTranslations1797000000000 implements MigrationInterface {
  name = 'AddTranslations1797000000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "champion_translation" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "locale" character varying(2) NOT NULL, "name" character varying NOT NULL, "title" character varying NOT NULL, "blurb" text NOT NULL, "lore" text NOT NULL, "allyTips" jsonb NOT NULL DEFAULT '[]', "enemyTips" jsonb NOT NULL DEFAULT '[]', "championId" uuid NOT NULL, CONSTRAINT "PK_ab9cd72d2b1be6e607fa3aeaf32" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "UQ_champion_translation_champion_locale" ON "champion_translation" ("championId", "locale") `,
    );
    await queryRunner.query(
      `CREATE TABLE "spell_translation" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "locale" character varying(2) NOT NULL, "name" character varying NOT NULL, "description" text NOT NULL, "spellId" uuid NOT NULL, CONSTRAINT "PK_a4168a84bbb9c997b45cdcaff08" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "UQ_spell_translation_spell_locale" ON "spell_translation" ("spellId", "locale") `,
    );
    await queryRunner.query(
      `CREATE TABLE "chroma_translation" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "locale" character varying(2) NOT NULL, "name" character varying NOT NULL, "chromaId" uuid NOT NULL, CONSTRAINT "PK_86485d17137613bbc0d7d5bb560" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "UQ_chroma_translation_chroma_locale" ON "chroma_translation" ("chromaId", "locale") `,
    );
    await queryRunner.query(
      `CREATE TABLE "skin_translation" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "locale" character varying(2) NOT NULL, "name" character varying NOT NULL, "skinId" uuid NOT NULL, CONSTRAINT "PK_51762c427ae88771fcd58aaad2a" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "UQ_skin_translation_skin_locale" ON "skin_translation" ("skinId", "locale") `,
    );
    await queryRunner.query(`ALTER TABLE "version" ADD "locales" jsonb NOT NULL DEFAULT '[]'`);
    // Reprise des textes français existants vers la locale « fr ».
    await queryRunner.query(
      `INSERT INTO "champion_translation" ("locale", "name", "title", "blurb", "lore", "allyTips", "enemyTips", "championId") SELECT 'fr', "name", "title", "blurb", "lore", "allyTips", "enemyTips", "id" FROM "champion"`,
    );
    await queryRunner.query(
      `INSERT INTO "spell_translation" ("locale", "name", "description", "spellId") SELECT 'fr', "name", "description", "id" FROM "spell"`,
    );
    await queryRunner.query(
      `INSERT INTO "chroma_translation" ("locale", "name", "chromaId") SELECT 'fr', "name", "id" FROM "chroma"`,
    );
    await queryRunner.query(
      `INSERT INTO "skin_translation" ("locale", "name", "skinId") SELECT 'fr', "name", "id" FROM "skin"`,
    );
    await queryRunner.query(`UPDATE "version" SET "locales" = '["fr"]'`);
    await queryRunner.query(`ALTER TABLE "spell" DROP COLUMN "name"`);
    await queryRunner.query(`ALTER TABLE "spell" DROP COLUMN "description"`);
    await queryRunner.query(`ALTER TABLE "champion" DROP COLUMN "name"`);
    await queryRunner.query(`ALTER TABLE "champion" DROP COLUMN "title"`);
    await queryRunner.query(`ALTER TABLE "champion" DROP COLUMN "blurb"`);
    await queryRunner.query(`ALTER TABLE "champion" DROP COLUMN "lore"`);
    await queryRunner.query(`ALTER TABLE "champion" DROP COLUMN "allyTips"`);
    await queryRunner.query(`ALTER TABLE "champion" DROP COLUMN "enemyTips"`);
    await queryRunner.query(`ALTER TABLE "chroma" DROP COLUMN "name"`);
    await queryRunner.query(`ALTER TABLE "skin" DROP COLUMN "name"`);
    await queryRunner.query(
      `ALTER TABLE "champion_translation" ADD CONSTRAINT "FK_b85a25361797877f6320078dda9" FOREIGN KEY ("championId") REFERENCES "champion"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "spell_translation" ADD CONSTRAINT "FK_afe640dc76b2d2f862015326633" FOREIGN KEY ("spellId") REFERENCES "spell"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "chroma_translation" ADD CONSTRAINT "FK_8faacb2208d86b363739cddf1c6" FOREIGN KEY ("chromaId") REFERENCES "chroma"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "skin_translation" ADD CONSTRAINT "FK_60923d25a72238cdee813707c52" FOREIGN KEY ("skinId") REFERENCES "skin"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "skin_translation" DROP CONSTRAINT "FK_60923d25a72238cdee813707c52"`);
    await queryRunner.query(`ALTER TABLE "chroma_translation" DROP CONSTRAINT "FK_8faacb2208d86b363739cddf1c6"`);
    await queryRunner.query(`ALTER TABLE "spell_translation" DROP CONSTRAINT "FK_afe640dc76b2d2f862015326633"`);
    await queryRunner.query(`ALTER TABLE "champion_translation" DROP CONSTRAINT "FK_b85a25361797877f6320078dda9"`);
    await queryRunner.query(`ALTER TABLE "version" DROP COLUMN "locales"`);
    // Les textes français redeviennent les colonnes d'origine.
    await queryRunner.query(`ALTER TABLE "skin" ADD "name" character varying`);
    await queryRunner.query(`ALTER TABLE "chroma" ADD "name" character varying`);
    await queryRunner.query(`ALTER TABLE "champion" ADD "name" character varying`);
    await queryRunner.query(`ALTER TABLE "champion" ADD "title" character varying`);
    await queryRunner.query(`ALTER TABLE "champion" ADD "blurb" text`);
    await queryRunner.query(`ALTER TABLE "champion" ADD "lore" text`);
    await queryRunner.query(`ALTER TABLE "champion" ADD "allyTips" jsonb NOT NULL DEFAULT '[]'`);
    await queryRunner.query(`ALTER TABLE "champion" ADD "enemyTips" jsonb NOT NULL DEFAULT '[]'`);
    await queryRunner.query(`ALTER TABLE "spell" ADD "name" character varying`);
    await queryRunner.query(`ALTER TABLE "spell" ADD "description" text`);
    await queryRunner.query(
      `UPDATE "skin" SET "name" = t."name" FROM "skin_translation" t WHERE t."skinId" = "skin"."id" AND t."locale" = 'fr'`,
    );
    await queryRunner.query(
      `UPDATE "chroma" SET "name" = t."name" FROM "chroma_translation" t WHERE t."chromaId" = "chroma"."id" AND t."locale" = 'fr'`,
    );
    await queryRunner.query(
      `UPDATE "champion" SET "name" = t."name", "title" = t."title", "blurb" = t."blurb", "lore" = t."lore", "allyTips" = t."allyTips", "enemyTips" = t."enemyTips" FROM "champion_translation" t WHERE t."championId" = "champion"."id" AND t."locale" = 'fr'`,
    );
    await queryRunner.query(
      `UPDATE "spell" SET "name" = t."name", "description" = t."description" FROM "spell_translation" t WHERE t."spellId" = "spell"."id" AND t."locale" = 'fr'`,
    );
    await queryRunner.query(`ALTER TABLE "skin" ALTER COLUMN "name" SET NOT NULL`);
    await queryRunner.query(`ALTER TABLE "chroma" ALTER COLUMN "name" SET NOT NULL`);
    await queryRunner.query(`ALTER TABLE "champion" ALTER COLUMN "name" SET NOT NULL`);
    await queryRunner.query(`ALTER TABLE "champion" ALTER COLUMN "title" SET NOT NULL`);
    await queryRunner.query(`ALTER TABLE "champion" ALTER COLUMN "blurb" SET NOT NULL`);
    await queryRunner.query(`ALTER TABLE "champion" ALTER COLUMN "lore" SET NOT NULL`);
    await queryRunner.query(`ALTER TABLE "spell" ALTER COLUMN "name" SET NOT NULL`);
    await queryRunner.query(`ALTER TABLE "spell" ALTER COLUMN "description" SET NOT NULL`);
    await queryRunner.query(`DROP INDEX "public"."UQ_skin_translation_skin_locale"`);
    await queryRunner.query(`DROP TABLE "skin_translation"`);
    await queryRunner.query(`DROP INDEX "public"."UQ_chroma_translation_chroma_locale"`);
    await queryRunner.query(`DROP TABLE "chroma_translation"`);
    await queryRunner.query(`DROP INDEX "public"."UQ_spell_translation_spell_locale"`);
    await queryRunner.query(`DROP TABLE "spell_translation"`);
    await queryRunner.query(`DROP INDEX "public"."UQ_champion_translation_champion_locale"`);
    await queryRunner.query(`DROP TABLE "champion_translation"`);
  }
}

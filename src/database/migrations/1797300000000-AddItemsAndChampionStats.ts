import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddItemsAndChampionStats1797300000000 implements MigrationInterface {
  name = 'AddItemsAndChampionStats1797300000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "item" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "key" integer NOT NULL, "image" character varying NOT NULL, "gold" jsonb NOT NULL, "purchasable" boolean NOT NULL DEFAULT false, "tags" jsonb NOT NULL DEFAULT '[]', "buildsFrom" jsonb NOT NULL DEFAULT '[]', "buildsInto" jsonb NOT NULL DEFAULT '[]', "stats" jsonb NOT NULL DEFAULT '{}', "requiredChampion" character varying, CONSTRAINT "PK_d3c0c71f23e7adcf952a1d13423" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(`CREATE UNIQUE INDEX "UQ_item_key" ON "item" ("key") `);
    await queryRunner.query(
      `CREATE TABLE "item_translation" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "locale" character varying(2) NOT NULL, "name" character varying NOT NULL, "plaintext" text NOT NULL DEFAULT '', "description" text NOT NULL, "itemId" uuid NOT NULL, CONSTRAINT "PK_44f4b950391d36b7dd049f049e8" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "UQ_item_translation_item_locale" ON "item_translation" ("itemId", "locale") `,
    );
    await queryRunner.query(`ALTER TABLE "version" ADD "itemLocales" jsonb NOT NULL DEFAULT '[]'`);
    await queryRunner.query(`ALTER TABLE "version" ADD "statsImported" boolean NOT NULL DEFAULT false`);
    await queryRunner.query(`ALTER TABLE "champion" ADD "stats" jsonb`);
    await queryRunner.query(
      `ALTER TABLE "item_translation" ADD CONSTRAINT "FK_d9999383d9810aa843d78d2b4b0" FOREIGN KEY ("itemId") REFERENCES "item"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "item_translation" DROP CONSTRAINT "FK_d9999383d9810aa843d78d2b4b0"`);
    await queryRunner.query(`ALTER TABLE "champion" DROP COLUMN "stats"`);
    await queryRunner.query(`ALTER TABLE "version" DROP COLUMN "statsImported"`);
    await queryRunner.query(`ALTER TABLE "version" DROP COLUMN "itemLocales"`);
    await queryRunner.query(`DROP INDEX "public"."UQ_item_translation_item_locale"`);
    await queryRunner.query(`DROP TABLE "item_translation"`);
    await queryRunner.query(`DROP INDEX "public"."UQ_item_key"`);
    await queryRunner.query(`DROP TABLE "item"`);
  }
}

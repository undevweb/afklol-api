import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddCompositions1797100000000 implements MigrationInterface {
  name = 'AddCompositions1797100000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "composition" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "slug" character varying(60) NOT NULL, "kind" character varying(10) NOT NULL, "theme" character varying(40) NOT NULL, "order" integer NOT NULL DEFAULT '0', "published" boolean NOT NULL DEFAULT true, "picks" jsonb NOT NULL DEFAULT '{}', CONSTRAINT "PK_fe1f22ddd91de262f6ef0b5f64d" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(`CREATE UNIQUE INDEX "UQ_composition_slug" ON "composition" ("slug") `);
    await queryRunner.query(
      `CREATE TABLE "composition_translation" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "locale" character varying(2) NOT NULL, "name" character varying NOT NULL, "plan" text NOT NULL, "strengths" jsonb NOT NULL DEFAULT '[]', "weaknesses" jsonb NOT NULL DEFAULT '[]', "compositionId" uuid NOT NULL, CONSTRAINT "PK_94cbad72973a0bd20b0f614e2f3" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "UQ_composition_translation_composition_locale" ON "composition_translation" ("compositionId", "locale") `,
    );
    await queryRunner.query(`ALTER TABLE "champion" ADD "regions" jsonb NOT NULL DEFAULT '[]'`);
    await queryRunner.query(`ALTER TABLE "champion" ADD "races" jsonb NOT NULL DEFAULT '[]'`);
    await queryRunner.query(`ALTER TABLE "champion" ADD "classes" jsonb NOT NULL DEFAULT '[]'`);
    await queryRunner.query(
      `ALTER TABLE "composition_translation" ADD CONSTRAINT "FK_bda8bf7e4aaa7d613a91e0d2c07" FOREIGN KEY ("compositionId") REFERENCES "composition"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "composition_translation" DROP CONSTRAINT "FK_bda8bf7e4aaa7d613a91e0d2c07"`);
    await queryRunner.query(`ALTER TABLE "champion" DROP COLUMN "classes"`);
    await queryRunner.query(`ALTER TABLE "champion" DROP COLUMN "races"`);
    await queryRunner.query(`ALTER TABLE "champion" DROP COLUMN "regions"`);
    await queryRunner.query(`DROP INDEX "public"."UQ_composition_translation_composition_locale"`);
    await queryRunner.query(`DROP TABLE "composition_translation"`);
    await queryRunner.query(`DROP INDEX "public"."UQ_composition_slug"`);
    await queryRunner.query(`DROP TABLE "composition"`);
  }
}

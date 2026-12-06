import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddChroma1796550820995 implements MigrationInterface {
  name = 'AddChroma1796550820995';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "chroma" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "key" integer NOT NULL, "name" character varying NOT NULL, "num" integer NOT NULL, "skinId" uuid NOT NULL, CONSTRAINT "PK_1c46cf06ff132d1c67e37bf7007" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(`CREATE INDEX "IDX_chroma_skinId" ON "chroma" ("skinId") `);
    await queryRunner.query(`ALTER TABLE "skin" ADD "num" integer NOT NULL DEFAULT '0'`);
    await queryRunner.query(
      `ALTER TABLE "chroma" ADD CONSTRAINT "FK_095970ea6312a90f09837386e3c" FOREIGN KEY ("skinId") REFERENCES "skin"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "chroma" DROP CONSTRAINT "FK_095970ea6312a90f09837386e3c"`);
    await queryRunner.query(`ALTER TABLE "skin" DROP COLUMN "num"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_chroma_skinId"`);
    await queryRunner.query(`DROP TABLE "chroma"`);
  }
}

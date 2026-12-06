import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddRiotCache1796900000000 implements MigrationInterface {
  name = 'AddRiotCache1796900000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "riot_cache" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "key" character varying NOT NULL, "payload" jsonb NOT NULL, "expiresAt" TIMESTAMP WITH TIME ZONE, "createdAt" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "PK_riot_cache_id" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(`CREATE UNIQUE INDEX "UQ_riot_cache_key" ON "riot_cache" ("key") `);
    await queryRunner.query(`CREATE INDEX "IDX_riot_cache_expiresAt" ON "riot_cache" ("expiresAt") `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX "public"."IDX_riot_cache_expiresAt"`);
    await queryRunner.query(`DROP INDEX "public"."UQ_riot_cache_key"`);
    await queryRunner.query(`DROP TABLE "riot_cache"`);
  }
}

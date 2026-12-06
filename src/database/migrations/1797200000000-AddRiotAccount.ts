import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddRiotAccount1797200000000 implements MigrationInterface {
  name = 'AddRiotAccount1797200000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "riot_account" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "puuid" character varying NOT NULL, "gameName" character varying NOT NULL, "tagLine" character varying NOT NULL, "nameKey" character varying NOT NULL, "platform" character varying NOT NULL, "profileIconId" integer, "summonerLevel" integer, "profileFetchedAt" TIMESTAMP WITH TIME ZONE, "lastSeenAt" TIMESTAMP WITH TIME ZONE NOT NULL, "createdAt" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "PK_894fdbc3ff812753bc95954e07b" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(`CREATE UNIQUE INDEX "UQ_riot_account_puuid" ON "riot_account" ("puuid") `);
    await queryRunner.query(`CREATE INDEX "IDX_riot_account_nameKey" ON "riot_account" ("nameKey") `);
    await queryRunner.query(`CREATE INDEX "IDX_riot_account_lastSeenAt" ON "riot_account" ("lastSeenAt") `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX "public"."IDX_riot_account_lastSeenAt"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_riot_account_nameKey"`);
    await queryRunner.query(`DROP INDEX "public"."UQ_riot_account_puuid"`);
    await queryRunner.query(`DROP TABLE "riot_account"`);
  }
}

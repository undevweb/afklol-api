import { MigrationInterface, QueryRunner } from 'typeorm';

export class InitSchema1795874103396 implements MigrationInterface {
  name = 'InitSchema1795874103396';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "role" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "label" character varying NOT NULL, CONSTRAINT "PK_b36bcfe02fc8de3c57a8b2391c2" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "social_network" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "provider" character varying NOT NULL, "providerId" character varying NOT NULL, "userId" uuid, "createdAt" TIMESTAMP NOT NULL DEFAULT now(), "username" character varying, "password" character varying, "email" character varying, "avatar" character varying, "accessToken" character varying, CONSTRAINT "UQ_USER_SOCIAL_NETWORK" UNIQUE ("userId", "provider"), CONSTRAINT "PK_db57ec926ad1d548459daae6491" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(`CREATE INDEX "IDX_23e3571acc1e65b7f5a19eb421" ON "social_network" ("username") `);
    await queryRunner.query(`CREATE INDEX "IDX_490473a6b0a5e09669e0ad1432" ON "social_network" ("provider") `);
    await queryRunner.query(
      `CREATE TABLE "user" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "displayName" character varying NOT NULL, "discriminator" character varying NOT NULL, "username" character varying NOT NULL, "slug" character varying NOT NULL, "avatar" character varying, "email" character varying, "emailVerified" boolean NOT NULL DEFAULT false, "emailVerificationToken" character varying, "passwordResetToken" character varying, "passwordResetTokenExpiresAt" TIMESTAMP WITH TIME ZONE, "preferences" text, CONSTRAINT "UQ_78a916df40e02a9deb1c4b75edb" UNIQUE ("username"), CONSTRAINT "UQ_ac08b39ccb744ea6682c0db1c2d" UNIQUE ("slug"), CONSTRAINT "PK_cace4a159ff9f2512dd42373760" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "refresh_token" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "token" character varying NOT NULL, "userId" character varying NOT NULL, "expiresAt" TIMESTAMP NOT NULL, "revoked" boolean NOT NULL DEFAULT false, "createdAt" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "PK_b575dd3c21fb0831013c909e7fe" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "version" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "name" character varying NOT NULL, "createdAt" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "PK_4fb5fbb15a43da9f35493107b1d" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "skin" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "key" integer NOT NULL, "name" character varying NOT NULL, "splashart" character varying NOT NULL, "video" character varying DEFAULT 'https://youtu.be/3k7dtvtkJxY?t=5', "price" integer DEFAULT '1350', "championId" uuid NOT NULL, CONSTRAINT "PK_97972756e0d7195ced4ee8a5a18" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(`CREATE INDEX "IDX_skin_championId" ON "skin" ("championId") `);
    await queryRunner.query(
      `CREATE TABLE "spell" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "slot" character varying(10) NOT NULL, "name" character varying NOT NULL, "description" text NOT NULL, "image" character varying NOT NULL, "animation" character varying, "championId" uuid NOT NULL, CONSTRAINT "PK_148c7e69812f7047fe34e3848fa" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(`CREATE UNIQUE INDEX "UQ_spell_champion_slot" ON "spell" ("championId", "slot") `);
    await queryRunner.query(
      `CREATE TABLE "champion" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "key" integer NOT NULL, "name" character varying NOT NULL, "title" character varying NOT NULL, "avatar" character varying NOT NULL, "priceRP" integer DEFAULT '975', "pricePI" integer DEFAULT '6300', "blurb" text NOT NULL, "lore" text NOT NULL, "lanes" jsonb NOT NULL DEFAULT '["top","jungle","support"]', "allyTips" jsonb NOT NULL DEFAULT '[]', "enemyTips" jsonb NOT NULL DEFAULT '[]', "free" boolean NOT NULL DEFAULT false, CONSTRAINT "PK_1b5629380079d160350cfc907b7" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(`CREATE UNIQUE INDEX "UQ_champion_key" ON "champion" ("key") `);
    await queryRunner.query(
      `CREATE TABLE "champion_info" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "attack" integer NOT NULL, "defense" integer NOT NULL, "magic" integer NOT NULL, "difficulty" integer NOT NULL, "championId" uuid NOT NULL, CONSTRAINT "REL_095689f8a2b0a02c9291da840d" UNIQUE ("championId"), CONSTRAINT "PK_c2363ae3fb5208b28b99aea0861" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(`CREATE UNIQUE INDEX "IDX_champion_info_championId" ON "champion_info" ("championId") `);
    await queryRunner.query(
      `CREATE TABLE "user_roles_role" ("userId" uuid NOT NULL, "roleId" uuid NOT NULL, CONSTRAINT "PK_b47cd6c84ee205ac5a713718292" PRIMARY KEY ("userId", "roleId"))`,
    );
    await queryRunner.query(`CREATE INDEX "IDX_5f9286e6c25594c6b88c108db7" ON "user_roles_role" ("userId") `);
    await queryRunner.query(`CREATE INDEX "IDX_4be2f7adf862634f5f803d246b" ON "user_roles_role" ("roleId") `);
    await queryRunner.query(
      `ALTER TABLE "social_network" ADD CONSTRAINT "FK_d3476d48be4619d44cf0f1f8dc2" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "skin" ADD CONSTRAINT "FK_5b1eb00f5520ff90613912f83d7" FOREIGN KEY ("championId") REFERENCES "champion"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "spell" ADD CONSTRAINT "FK_8317565eb8ce8c5b30636ec1e5e" FOREIGN KEY ("championId") REFERENCES "champion"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "champion_info" ADD CONSTRAINT "FK_095689f8a2b0a02c9291da840d8" FOREIGN KEY ("championId") REFERENCES "champion"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "user_roles_role" ADD CONSTRAINT "FK_5f9286e6c25594c6b88c108db77" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE`,
    );
    await queryRunner.query(
      `ALTER TABLE "user_roles_role" ADD CONSTRAINT "FK_4be2f7adf862634f5f803d246b8" FOREIGN KEY ("roleId") REFERENCES "role"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "user_roles_role" DROP CONSTRAINT "FK_4be2f7adf862634f5f803d246b8"`);
    await queryRunner.query(`ALTER TABLE "user_roles_role" DROP CONSTRAINT "FK_5f9286e6c25594c6b88c108db77"`);
    await queryRunner.query(`ALTER TABLE "champion_info" DROP CONSTRAINT "FK_095689f8a2b0a02c9291da840d8"`);
    await queryRunner.query(`ALTER TABLE "spell" DROP CONSTRAINT "FK_8317565eb8ce8c5b30636ec1e5e"`);
    await queryRunner.query(`ALTER TABLE "skin" DROP CONSTRAINT "FK_5b1eb00f5520ff90613912f83d7"`);
    await queryRunner.query(`ALTER TABLE "social_network" DROP CONSTRAINT "FK_d3476d48be4619d44cf0f1f8dc2"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_4be2f7adf862634f5f803d246b"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_5f9286e6c25594c6b88c108db7"`);
    await queryRunner.query(`DROP TABLE "user_roles_role"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_champion_info_championId"`);
    await queryRunner.query(`DROP TABLE "champion_info"`);
    await queryRunner.query(`DROP INDEX "public"."UQ_champion_key"`);
    await queryRunner.query(`DROP TABLE "champion"`);
    await queryRunner.query(`DROP INDEX "public"."UQ_spell_champion_slot"`);
    await queryRunner.query(`DROP TABLE "spell"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_skin_championId"`);
    await queryRunner.query(`DROP TABLE "skin"`);
    await queryRunner.query(`DROP TABLE "version"`);
    await queryRunner.query(`DROP TABLE "refresh_token"`);
    await queryRunner.query(`DROP TABLE "user"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_490473a6b0a5e09669e0ad1432"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_23e3571acc1e65b7f5a19eb421"`);
    await queryRunner.query(`DROP TABLE "social_network"`);
    await queryRunner.query(`DROP TABLE "role"`);
  }
}

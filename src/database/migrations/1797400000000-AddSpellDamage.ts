import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddSpellDamage1797400000000 implements MigrationInterface {
  name = 'AddSpellDamage1797400000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "version" ADD "communityDragonImported" boolean NOT NULL DEFAULT false`);
    await queryRunner.query(`ALTER TABLE "spell" ADD "damage" jsonb`);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "spell" DROP COLUMN "damage"`);
    await queryRunner.query(`ALTER TABLE "version" DROP COLUMN "communityDragonImported"`);
  }
}

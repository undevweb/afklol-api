import { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Les rôles sont des lignes de la table `role` (`RoleEntity.label` est un varchar), pas du schéma : sans cette
 * migration, staging/prod n'ont aucun rôle et la commande `admin` échoue (« rôle ADMIN introuvable »).
 */
export class AddBaseRoles1795874103397 implements MigrationInterface {
  name = 'AddBaseRoles1795874103397';

  private readonly labels = ['MEMBER', 'VIP', 'ADMIN', 'GUEST'];

  public async up(queryRunner: QueryRunner): Promise<void> {
    for (const label of this.labels) {
      await queryRunner.query(
        `INSERT INTO "role" (id, label)
         SELECT gen_random_uuid(), $1::text
         WHERE NOT EXISTS (SELECT 1 FROM "role" WHERE label = $1::text)`,
        [label],
      );
    }
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DELETE FROM "role" WHERE label = ANY($1)`, [this.labels]);
  }
}

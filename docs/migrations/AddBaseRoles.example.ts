// MODELE (hors src/, non compile). A copier dans src/database/migrations/ avec un horodatage
// POSTERIEUR a la migration InitialSchema (la table "role" doit deja exister), puis renommer la
// classe et `name` avec ce meme horodatage. Les roles sont des LIGNES en base (RoleEntity.label
// est un varchar, pas un enum Postgres) : sans cette migration, staging/prod n'ont aucun role
// et la commande `admin` echoue ("role ADMIN introuvable").

import { MigrationInterface, QueryRunner } from 'typeorm';

/*
 * Les 4 roles de base (MEMBER, VIP, ADMIN, GUEST) n'avaient jamais ete migres — seulement
 * crees a la main en local a un moment donne. Decouvert en generant le tout premier compte
 * admin sur un environnement fraichement deploye (staging/prod) : role ADMIN introuvable.
 * Meme raison que AddEditorAndIllustratorRoles : RoleEntity.label est une colonne varchar,
 * pas un enum Postgres, donc les lignes doivent exister en base, pas seulement dans RolesEnum.
 */
export class AddBaseRoles1788200000007 implements MigrationInterface {
  name = 'AddBaseRoles1788200000007';

  private readonly labels = ['MEMBER', 'VIP', 'ADMIN', 'GUEST'];

  public async up(queryRunner: QueryRunner): Promise<void> {
    for (const label of this.labels) {
      await queryRunner.query(
        `INSERT INTO "public"."role" (id, label)
         SELECT public.uuid_generate_v4(), $1::text
         WHERE NOT EXISTS (SELECT 1 FROM "public"."role" WHERE label = $1::text)`,
        [label],
      );
    }
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `DELETE FROM "public"."role" WHERE label = ANY($1)`,
      [this.labels],
    );
  }
}

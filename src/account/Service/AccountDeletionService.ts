import { ConflictException, Inject, Injectable, Logger, NotFoundException } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { RefreshTokenEntity } from '../../user/Database/Entity/RefreshTokenEntity';
import { UserEntity } from '../../user/Database/Entity/UserEntity';
import { RolesEnum } from '../../user/Enum/RolesEnum';
import { AdminAccountService } from '../../user/Service/AdminAccountService';
import { PasswordCheckService } from '../../user/Service/PasswordCheckService';
import { SessionRevocationService } from '../../user/Service/SessionRevocationService';
import { AccountErasureRegistryService } from './AccountErasureRegistryService';

/**
 * La suppression d'un compte : par son titulaire (RGPD : droit à l'effacement, `delete`) ou par un administrateur
 * (`deleteByAdmin`). Pour le titulaire, dans l'ordre :
 *
 * 1. le compte doit pouvoir être supprimé (pas un administrateur) et, s'il a un mot de passe, le titulaire le redonne
 *    (`PasswordCheckService` : les essais sont limités) ;
 * 2. les étapes `beforeErase` des domaines (prestataires extérieurs) : si l'une échoue, **rien n'est supprimé** ;
 * 3. toutes les données sont effacées en une seule transaction (étapes `erase` des domaines, sessions, utilisateur) :
 *    tout ou rien.
 *
 * Presque tout part avec l'utilisateur par les suppressions en cascade de la base. Un test relit le schéma pour qu'une
 * future table rattachée à un utilisateur ne soit jamais oubliée.
 *
 * Les dumps Postgres sont gardés 14 jours (staging) / 30 jours (prod) : la politique de confidentialité doit le dire.
 */
@Injectable()
export class AccountDeletionService {
  private readonly logger = new Logger(AccountDeletionService.name);

  constructor(
    @Inject('DATA_SOURCE') private readonly dataSource: DataSource,
    private readonly registry: AccountErasureRegistryService,
    private readonly passwordCheck: PasswordCheckService,
    private readonly adminAccounts: AdminAccountService,
    private readonly sessions: SessionRevocationService,
  ) {}

  async delete(userId: string, password?: string): Promise<void> {
    const user = await this.dataSource.manager.findOne(UserEntity, { where: { id: userId } });

    if (!user) {
      throw new NotFoundException();
    }

    // Supprimer le dernier administrateur priverait l'application de sa gestion.
    if (user.roles?.some((role) => role.label === RolesEnum.ADMIN)) {
      throw new ConflictException('ADMIN_ACCOUNT_PROTECTED');
    }

    // Une session volée ne suffit pas à tout effacer ; les essais de mot de passe sont limités.
    await this.passwordCheck.assertCurrentPassword(userId, password);
    await this.erase(userId);

    // Seul l'identifiant (déjà effacé) : aucune donnée personnelle dans le journal.
    this.logger.log(`Compte ${userId} supprimé à la demande de son titulaire`);
  }

  /**
   * Un administrateur supprime le compte d'un utilisateur : même effacement que pour le titulaire (étapes des domaines
   * comprises), sans son mot de passe. Jamais son propre compte, jamais le dernier administrateur. Avant, la route
   * supprimait la ligne `user` seule : refusée par une clé étrangère dès que le compte possédait quelque chose, et sans
   * passer par les étapes d'effacement des domaines.
   */
  async deleteByAdmin(adminId: string, userId: string): Promise<void> {
    if (adminId === userId) {
      throw new ConflictException('CANNOT_DELETE_SELF');
    }

    if (!(await this.dataSource.manager.exists(UserEntity, { where: { id: userId } }))) {
      throw new NotFoundException();
    }

    await this.adminAccounts.ensureNotLastAdmin(userId);
    await this.erase(userId);

    this.logger.log(`Compte ${userId} supprimé par l'administrateur ${adminId}`);
  }

  private async erase(userId: string): Promise<void> {
    for (const step of this.registry.steps()) {
      await step.beforeErase?.(userId);
    }

    await this.dataSource.transaction(async (manager) => {
      for (const step of this.registry.steps()) {
        await step.erase?.(manager, userId);
      }

      await manager.delete(RefreshTokenEntity, { userId });
      // Le reste (comptes liés, rôles, données rattachées avec cascade...) part avec l'utilisateur.
      await manager.delete(UserEntity, { id: userId });
    });

    // Les sessions sont parties avec le compte : on prévient ceux qui écoutent (connexions temps réel à couper).
    this.sessions.notify(userId);
  }
}

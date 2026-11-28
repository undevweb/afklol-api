import { Controller, Delete, Param, ParseUUIDPipe, Request } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { RolesEnum } from '../../../user/Enum/RolesEnum';
import { Roles } from '../../../user/Security/RolesDecorator';
import { AccountDeletionService } from '../../Service/AccountDeletionService';

/**
 * Un administrateur supprime le compte d'un utilisateur. La route vit ici, et non dans `UserController` : la
 * suppression traverse tous les domaines (étapes d'effacement), que le module `user` ne connaît pas. Avant, elle
 * supprimait la ligne `user` seule.
 */
@ApiTags('User')
@Roles(RolesEnum.ADMIN)
@Controller('users')
export class AdminAccountController {
  constructor(private readonly deletion: AccountDeletionService) {}

  @Delete(':id')
  async remove(@Request() req: { user: { id: string } }, @Param('id', ParseUUIDPipe) id: string): Promise<void> {
    await this.deletion.deleteByAdmin(req.user.id, id);
  }
}

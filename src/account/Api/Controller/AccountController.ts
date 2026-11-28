import { Body, Controller, Delete, Request, Res } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import type { Response } from 'express';
import { TokenService } from '../../../user/Service/TokenService';
import { AccountDeletionService } from '../../Service/AccountDeletionService';
import { AccountDeletionDto } from '../Dto/AccountDeletionDto';

/** Le compte du joueur connecté : tout part du jeton, jamais d'un identifiant reçu. */
@ApiTags('Me')
@Controller('me')
export class AccountController {
  constructor(
    private readonly deletion: AccountDeletionService,
    private readonly tokenService: TokenService,
  ) {}

  /** Supprime définitivement le compte et ses données, puis ferme la session (les cookies sont effacés). */
  @Delete()
  async remove(
    @Request() req: { user: { id: string } },
    @Res({ passthrough: true }) res: Response,
    @Body() body: AccountDeletionDto,
  ): Promise<{ success: true }> {
    await this.deletion.delete(req.user.id, body?.password);
    this.tokenService.clearCookies(res);

    return { success: true };
  }
}

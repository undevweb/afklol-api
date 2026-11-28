import { Body, Controller, HttpCode, Post, Put, Request } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { EmailChangeResult, EmailChangeService } from '../../../Service/EmailChangeService';
import { EmailVerificationService } from '../../../Service/EmailVerificationService';
import { MeEmailPutdto } from '../../Dto/MeEmailPutdto';

/** L'adresse e-mail du compte connecté : tout part du jeton, jamais d'un identifiant reçu. */
@ApiTags('Me')
@Controller('me/email')
export class MeEmailController {
  constructor(
    private readonly verification: EmailVerificationService,
    private readonly change: EmailChangeService,
  ) {}

  /** Enregistre une nouvelle adresse (non confirmée) et tente d'envoyer le courrier de confirmation. */
  @Put()
  async put(@Request() req: { user: { id: string } }, @Body() dto: MeEmailPutdto): Promise<EmailChangeResult> {
    return await this.change.change(req.user.id, dto.email, dto.currentPassword);
  }

  /** Renvoie le courrier de confirmation à l'adresse déjà enregistrée sur le compte. */
  @Post('verification')
  @HttpCode(200)
  async resend(@Request() req: { user: { id: string } }): Promise<{ success: true }> {
    await this.verification.resend(req.user.id);

    return { success: true };
  }
}

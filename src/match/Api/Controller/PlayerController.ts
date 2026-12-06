import { ApiTags } from '@nestjs/swagger';
import { Controller, Get, Query } from '@nestjs/common';
import { Public } from '../../../user/Security/PublicDecorator';
import { RiotAccountService } from '../../Service/RiotAccountService';
import { PlayerSuggestionInterface } from '../../Interface/RiotAccountRecordInterface';
import { PlayerSuggestionQueryDto } from '../Dto/PlayerSuggestionQueryDto';

/** Les joueurs déjà cherchés sur le site : base locale, aucun appel à Riot. */
@ApiTags('Match')
@Controller('players')
export class PlayerController {
  constructor(private readonly accounts: RiotAccountService) {}

  @Public()
  @Get('suggestions')
  async getSuggestions(@Query() query: PlayerSuggestionQueryDto): Promise<PlayerSuggestionInterface[]> {
    return this.accounts.suggest(query.q, query.platform ?? null);
  }
}

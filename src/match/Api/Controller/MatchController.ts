import { ApiTags } from '@nestjs/swagger';
import { Controller, Get, Param, Query } from '@nestjs/common';
import { Public } from '../../../user/Security/PublicDecorator';
import { MatchHistoryService } from '../../Service/MatchHistoryService';
import { DataDragonService } from '../../Service/DataDragonService';
import { MatchHistoryInterface, MatchInterface } from '../../Interface/MatchInterface';
import { StaticDataInterface } from '../../Interface/StaticDataInterface';
import { TimelineInterface } from '../../Interface/TimelineInterface';
import { MatchHistoryQueryDto } from '../Dto/MatchHistoryQueryDto';
import { StaticDataQueryDto } from '../Dto/StaticDataQueryDto';

/** Historique de parties d'un joueur LoL : l'API Riot n'est jamais appelée depuis le navigateur. */
@ApiTags('Match')
@Controller('matches')
export class MatchController {
  constructor(
    private readonly history: MatchHistoryService,
    private readonly dataDragon: DataDragonService,
  ) {}

  @Public()
  @Get('history')
  async getHistory(@Query() query: MatchHistoryQueryDto): Promise<MatchHistoryInterface> {
    return this.history.getHistory(query.platform, query.riotId, query.start ?? 0, query.count ?? 10);
  }

  @Public()
  @Get('static')
  async getStatic(@Query() query: StaticDataQueryDto): Promise<StaticDataInterface> {
    return this.dataDragon.getStatic(query.lang ?? 'fr_FR');
  }

  @Public()
  @Get('/:matchId')
  async getMatch(@Param('matchId') matchId: string): Promise<MatchInterface> {
    return this.history.getMatch(matchId);
  }

  @Public()
  @Get('/:matchId/timeline')
  async getTimeline(@Param('matchId') matchId: string): Promise<TimelineInterface> {
    return this.history.getTimeline(matchId);
  }
}

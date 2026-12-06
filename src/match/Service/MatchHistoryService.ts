import { Injectable } from '@nestjs/common';
import { RiotHttpService } from './RiotHttpService';
import { RiotCacheService } from './RiotCacheService';
import { PlatformEnum } from '../Enum/PlatformEnum';
import { parseRiotId, platformOfMatchId, regionalRouteOf } from '../Function/platform';
import { mapMatch, summarizeMatch } from '../Function/matchMapper';
import { mapTimeline } from '../Function/timelineMapper';
import { RiotException, riotNotFound } from '../Exception/RiotException';
import { MatchHistoryInterface, MatchInterface, RiotAccountInterface } from '../Interface/MatchInterface';
import { RiotAccountRaw, RiotMatchRaw, RiotTimelineRaw } from '../Interface/RiotRawInterface';
import { TimelineInterface } from '../Interface/TimelineInterface';

const ACCOUNT_TTL_MS = 86_400_000;
const IDS_TTL_MS = 120_000;
/** Version du format gardé en base : la changer rend les anciennes entrées inutiles (elles ne sont plus relues). */
const FORMAT = 'v1';
/** La timeline a changé de forme (objets, xp, or courant) : ses entrées v1 ne sont plus relues. */
const TIMELINE_FORMAT = 'v2';

/** L'historique d'un joueur et le détail de ses parties : Account-V1 puis Match-V5, avec cache. */
@Injectable()
export class MatchHistoryService {
  constructor(
    private readonly http: RiotHttpService,
    private readonly cache: RiotCacheService,
  ) {}

  async getHistory(
    platform: PlatformEnum,
    riotId: string,
    start: number,
    count: number,
  ): Promise<MatchHistoryInterface> {
    const parsed = parseRiotId(riotId);

    if (!parsed) {
      throw new RiotException(400, 'INVALID_RIOT_ID');
    }

    const region = regionalRouteOf(platform);
    const account = await this.cache.remember<RiotAccountInterface>(
      `account:${FORMAT}:${parsed.gameName.toLowerCase()}#${parsed.tagLine.toLowerCase()}`,
      ACCOUNT_TTL_MS,
      async () => {
        const name = encodeURIComponent(parsed.gameName);
        const tag = encodeURIComponent(parsed.tagLine);
        const raw = await this.http.get<RiotAccountRaw>(region, `/riot/account/v1/accounts/by-riot-id/${name}/${tag}`);

        return raw && { puuid: raw.puuid, gameName: raw.gameName, tagLine: raw.tagLine };
      },
    );

    if (!account) {
      throw riotNotFound('PLAYER_NOT_FOUND');
    }

    const ids = await this.cache.remember<string[]>(
      `ids:${FORMAT}:${account.puuid}:${region}:${start}:${count}`,
      IDS_TTL_MS,
      () =>
        this.http.get<string[]>(
          region,
          `/lol/match/v5/matches/by-puuid/${account.puuid}/ids?start=${start}&count=${count}`,
        ),
    );

    const matches = await Promise.all((ids ?? []).map((id) => this.findMatch(id)));

    return {
      account,
      platform,
      start,
      hasMore: (ids ?? []).length === count,
      matches: matches.flatMap((match) => {
        const summary = match && summarizeMatch(match, account.puuid);

        return summary ? [summary] : [];
      }),
    };
  }

  async getMatch(matchId: string): Promise<MatchInterface> {
    const match = await this.findMatch(matchId);

    if (!match) {
      throw riotNotFound('MATCH_NOT_FOUND');
    }

    return match;
  }

  async getTimeline(matchId: string): Promise<TimelineInterface> {
    const platform = this.platformOf(matchId);
    const timeline = await this.cache.remember<TimelineInterface>(
      `timeline:${TIMELINE_FORMAT}:${matchId}`,
      null,
      async () => {
        const raw = await this.http.get<RiotTimelineRaw>(
          regionalRouteOf(platform),
          `/lol/match/v5/matches/${matchId}/timeline`,
        );

        return raw && mapTimeline(raw);
      },
    );

    if (!timeline) {
      throw riotNotFound('TIMELINE_NOT_FOUND');
    }

    return timeline;
  }

  /** Une partie terminée ne change plus : gardée sans limite de durée. Null si Riot ne la connaît pas. */
  private async findMatch(matchId: string): Promise<MatchInterface | null> {
    const platform = this.platformOf(matchId);

    return this.cache.remember<MatchInterface>(`match:${FORMAT}:${matchId}`, null, async () => {
      const raw = await this.http.get<RiotMatchRaw>(regionalRouteOf(platform), `/lol/match/v5/matches/${matchId}`);

      return raw && mapMatch(raw);
    });
  }

  private platformOf(matchId: string): PlatformEnum {
    const platform = /^[A-Za-z0-9]+_\d{5,}$/.test(matchId) ? platformOfMatchId(matchId) : null;

    if (!platform) {
      throw new RiotException(400, 'INVALID_MATCH_ID');
    }

    return platform;
  }
}

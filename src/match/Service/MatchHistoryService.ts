import { Injectable } from '@nestjs/common';
import { RiotHttpService } from './RiotHttpService';
import { RiotCacheService } from './RiotCacheService';
import { RiotAccountService } from './RiotAccountService';
import { candidateTags, MAX_TAG_GUESSES, parseGameName } from '../Function/riotIdGuess';
import { PlatformEnum } from '../Enum/PlatformEnum';
import { parseRiotId, platformOfMatchId, regionalRouteOf } from '../Function/platform';
import { CUSTOM_QUEUE_ID, mapMatch, summarizeMatch } from '../Function/matchMapper';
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
    private readonly accounts: RiotAccountService,
  ) {}

  async getHistory(
    platform: PlatformEnum,
    riotId: string,
    start: number,
    count: number,
  ): Promise<MatchHistoryInterface> {
    const region = regionalRouteOf(platform);
    const account = await this.resolveAccount(platform, riotId);

    if (start === 0) {
      await this.accounts.record(account, platform);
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
        const summary = match && match.queueId !== CUSTOM_QUEUE_ID && summarizeMatch(match, account.puuid);

        return summary ? [summary] : [];
      }),
    };
  }

  /**
   * `Pseudo#TAG` : une recherche exacte. `Pseudo` seul : Riot n'a pas de recherche par pseudo, on essaie les tags déjà
   * vus pour ce pseudo puis les tags courants du serveur (au plus `MAX_TAG_GUESSES`, tant que la clé a de la marge).
   */
  private async resolveAccount(platform: PlatformEnum, riotId: string): Promise<RiotAccountInterface> {
    if (riotId.includes('#')) {
      const parsed = parseRiotId(riotId);

      if (!parsed) {
        throw new RiotException(400, 'INVALID_RIOT_ID');
      }

      const account = await this.findAccount(platform, parsed.gameName, parsed.tagLine);

      if (!account) {
        throw riotNotFound('PLAYER_NOT_FOUND');
      }

      return account;
    }

    const gameName = parseGameName(riotId);

    if (!gameName) {
      throw new RiotException(400, 'INVALID_RIOT_ID');
    }

    const known = await this.accounts.knownTags(gameName, platform, MAX_TAG_GUESSES);

    for (const [index, tagLine] of candidateTags(platform, known).entries()) {
      if (index > 0 && !this.http.canSpare()) {
        break;
      }

      const account = await this.findAccount(platform, gameName, tagLine);

      if (account) {
        return account;
      }
    }

    throw riotNotFound('TAG_REQUIRED');
  }

  private async findAccount(
    platform: PlatformEnum,
    gameName: string,
    tagLine: string,
  ): Promise<RiotAccountInterface | null> {
    return this.cache.remember<RiotAccountInterface>(
      `account:${FORMAT}:${gameName.toLowerCase()}#${tagLine.toLowerCase()}`,
      ACCOUNT_TTL_MS,
      async () => {
        const name = encodeURIComponent(gameName);
        const tag = encodeURIComponent(tagLine);
        const raw = await this.http.get<RiotAccountRaw>(
          regionalRouteOf(platform),
          `/riot/account/v1/accounts/by-riot-id/${name}/${tag}`,
        );

        return raw && { puuid: raw.puuid, gameName: raw.gameName, tagLine: raw.tagLine };
      },
    );
  }

  async getMatch(matchId: string): Promise<MatchInterface> {
    const match = await this.findMatch(matchId);

    if (!match || match.queueId === CUSTOM_QUEUE_ID) {
      throw riotNotFound('MATCH_NOT_FOUND');
    }

    return match;
  }

  async getTimeline(matchId: string): Promise<TimelineInterface> {
    const platform = this.platformOf(matchId);
    const match = await this.findMatch(matchId);

    if (match?.queueId === CUSTOM_QUEUE_ID) {
      throw riotNotFound('TIMELINE_NOT_FOUND');
    }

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

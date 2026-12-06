import { Injectable } from '@nestjs/common';
import { WinstonLogger } from '../../logger/winston-logger';
import { RiotAccountRepository } from '../Database/Repository/RiotAccountRepository';
import { RiotHttpService } from './RiotHttpService';
import { PlatformEnum } from '../Enum/PlatformEnum';
import { RiotAccountInterface } from '../Interface/MatchInterface';
import { PlayerSuggestionInterface } from '../Interface/RiotAccountRecordInterface';
import { RiotSummonerRaw } from '../Interface/RiotRawInterface';

/** Un compte non revu depuis ce délai est effacé : voir « Conservation » de la politique de confidentialité. */
export const RETENTION_DAYS = 365;
/** L'icône et le niveau sont relus chez Riot au plus une fois par jour et par compte. */
const PROFILE_TTL_MS = 86_400_000;
const PURGE_EVERY_MS = 3_600_000;
export const SUGGESTION_LIMIT = 8;

/** La base des comptes déjà trouvés : enregistrée à chaque recherche réussie, relue par l'autocomplétion. */
@Injectable()
export class RiotAccountService {
  private lastPurge = 0;

  constructor(
    private readonly repository: RiotAccountRepository,
    private readonly http: RiotHttpService,
    private readonly logger: WinstonLogger,
  ) {}

  /** Enregistre ou met à jour le compte trouvé. Ne fait jamais échouer la recherche qui l'a trouvé. */
  async record(account: RiotAccountInterface, platform: PlatformEnum): Promise<void> {
    try {
      const now = new Date();
      const known = await this.repository.findByPuuid(account.puuid);
      const stale = !known?.profileFetchedAt || now.getTime() - known.profileFetchedAt.getTime() > PROFILE_TTL_MS;
      const profile = stale ? await this.fetchProfile(account.puuid, platform) : null;

      await this.repository.upsertAccount({
        puuid: account.puuid,
        gameName: account.gameName,
        tagLine: account.tagLine,
        nameKey: account.gameName.toLowerCase(),
        platform,
        lastSeenAt: now,
        ...(profile && { ...profile, profileFetchedAt: now }),
      });
      await this.purgeSometimes(now);
    } catch (error) {
      this.logger.warn(`Compte Riot non enregistré : ${String(error)}`, 'RIOT');
    }
  }

  /** Les tags déjà vus pour ce pseudo exact sur ce serveur. */
  async knownTags(gameName: string, platform: PlatformEnum, limit: number): Promise<string[]> {
    return this.repository.findTagsOfName(gameName.toLowerCase(), platform, limit);
  }

  /** Les comptes dont le pseudo commence par la saisie (« Pseudo » ou « Pseudo#T »), les plus récents d'abord. */
  async suggest(input: string, platform: PlatformEnum | null): Promise<PlayerSuggestionInterface[]> {
    const index = input.indexOf('#');
    const name = (index === -1 ? input : input.slice(0, index)).trim().toLowerCase();
    const tag =
      index === -1
        ? null
        : input
            .slice(index + 1)
            .trim()
            .toLowerCase();

    if (name.length < 2) {
      return [];
    }

    const rows = await this.repository.searchByPrefix(name, tag || null, platform, SUGGESTION_LIMIT);

    return rows.map((row) => ({
      gameName: row.gameName as string,
      tagLine: row.tagLine as string,
      platform: row.platform as string,
      profileIconId: row.profileIconId ?? null,
      summonerLevel: row.summonerLevel ?? null,
    }));
  }

  /** Icône et niveau (Summoner-V4) : facultatifs, on s'en passe si Riot est occupé ou refuse. */
  private async fetchProfile(
    puuid: string,
    platform: PlatformEnum,
  ): Promise<{ profileIconId: number; summonerLevel: number } | null> {
    if (!this.http.canSpare()) {
      return null;
    }

    try {
      const raw = await this.http.get<RiotSummonerRaw>(platform, `/lol/summoner/v4/summoners/by-puuid/${puuid}`);

      return raw && { profileIconId: raw.profileIconId, summonerLevel: raw.summonerLevel };
    } catch {
      return null;
    }
  }

  private async purgeSometimes(now: Date): Promise<void> {
    if (now.getTime() - this.lastPurge > PURGE_EVERY_MS) {
      this.lastPurge = now.getTime();
      await this.repository.deleteSeenBefore(new Date(now.getTime() - RETENTION_DAYS * 86_400_000));
    }
  }
}

import { CHAMPION_STAT_KEYS, ChampionStatsInterface } from '../Interface/ChampionStatsInterface';
import { RiotChampionData } from '../Service/RiotApiService';

/** Les vingt stats de base du champion (rien d'autre de `stats`), 0 si Data Dragon en oublie une. */
export function championStatsFromRiot(data: RiotChampionData): ChampionStatsInterface {
  return Object.fromEntries(
    CHAMPION_STAT_KEYS.map((key) => [key, Number(data.stats?.[key] ?? 0)]),
  ) as unknown as ChampionStatsInterface;
}

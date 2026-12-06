import { PlatformEnum, RegionalRouteEnum } from '../Enum/PlatformEnum';

const ROUTES: Record<PlatformEnum, RegionalRouteEnum> = {
  [PlatformEnum.BR1]: RegionalRouteEnum.AMERICAS,
  [PlatformEnum.LA1]: RegionalRouteEnum.AMERICAS,
  [PlatformEnum.LA2]: RegionalRouteEnum.AMERICAS,
  [PlatformEnum.NA1]: RegionalRouteEnum.AMERICAS,
  [PlatformEnum.JP1]: RegionalRouteEnum.ASIA,
  [PlatformEnum.KR]: RegionalRouteEnum.ASIA,
  [PlatformEnum.EUN1]: RegionalRouteEnum.EUROPE,
  [PlatformEnum.EUW1]: RegionalRouteEnum.EUROPE,
  [PlatformEnum.ME1]: RegionalRouteEnum.EUROPE,
  [PlatformEnum.RU]: RegionalRouteEnum.EUROPE,
  [PlatformEnum.TR1]: RegionalRouteEnum.EUROPE,
  [PlatformEnum.OC1]: RegionalRouteEnum.SEA,
  [PlatformEnum.SG2]: RegionalRouteEnum.SEA,
  [PlatformEnum.TW2]: RegionalRouteEnum.SEA,
  [PlatformEnum.VN2]: RegionalRouteEnum.SEA,
};

export const regionalRouteOf = (platform: PlatformEnum): RegionalRouteEnum => ROUTES[platform];

/** La plateforme d'une partie d'après son identifiant (`EUW1_7123456789` → `euw1`), null si préfixe inconnu. */
export function platformOfMatchId(matchId: string): PlatformEnum | null {
  const prefix = matchId.split('_')[0]?.toLowerCase();

  return (Object.values(PlatformEnum) as string[]).includes(prefix) ? (prefix as PlatformEnum) : null;
}

/** Découpe « Nom#TAG » ; le nom peut contenir des espaces, jamais de « # ». Null si le format est faux. */
export function parseRiotId(riotId: string): { gameName: string; tagLine: string } | null {
  const index = riotId.lastIndexOf('#');
  const gameName = riotId.slice(0, index).trim();
  const tagLine = riotId.slice(index + 1).trim();

  if (index < 1 || gameName.length < 3 || gameName.length > 16 || tagLine.length < 2 || tagLine.length > 5) {
    return null;
  }

  return { gameName, tagLine };
}

import { PlatformEnum, RegionalRouteEnum } from '../Enum/PlatformEnum';
import { parseRiotId, platformOfMatchId, regionalRouteOf } from './platform';

describe('platform', () => {
  it('route chaque plateforme vers sa région', () => {
    expect(regionalRouteOf(PlatformEnum.EUW1)).toBe(RegionalRouteEnum.EUROPE);
    expect(regionalRouteOf(PlatformEnum.NA1)).toBe(RegionalRouteEnum.AMERICAS);
    expect(regionalRouteOf(PlatformEnum.KR)).toBe(RegionalRouteEnum.ASIA);
    expect(regionalRouteOf(PlatformEnum.OC1)).toBe(RegionalRouteEnum.SEA);
    expect(Object.values(PlatformEnum).every((platform) => regionalRouteOf(platform))).toBe(true);
  });

  it('lit la plateforme dans l’identifiant de partie', () => {
    expect(platformOfMatchId('EUW1_7123456789')).toBe('euw1');
    expect(platformOfMatchId('KR_123')).toBe('kr');
    expect(platformOfMatchId('XX9_123')).toBeNull();
  });

  it('découpe un Riot ID, espaces permis dans le nom', () => {
    expect(parseRiotId('Mon Pseudo#EUW')).toEqual({ gameName: 'Mon Pseudo', tagLine: 'EUW' });
    expect(parseRiotId('  Faker#KR1 ')).toEqual({ gameName: 'Faker', tagLine: 'KR1' });
  });

  it.each(['Pseudo', '#EUW', 'Pseudo#', 'ab#EUW', 'Pseudo#T', 'Pseudo#TROPLONG'])('refuse « %s »', (riotId) => {
    expect(parseRiotId(riotId)).toBeNull();
  });
});

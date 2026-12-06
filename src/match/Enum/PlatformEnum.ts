/** Les plateformes de jeu Riot (le serveur d'un joueur) ; la valeur est celle des adresses de l'API. */
export enum PlatformEnum {
  BR1 = 'br1',
  EUN1 = 'eun1',
  EUW1 = 'euw1',
  JP1 = 'jp1',
  KR = 'kr',
  LA1 = 'la1',
  LA2 = 'la2',
  ME1 = 'me1',
  NA1 = 'na1',
  OC1 = 'oc1',
  RU = 'ru',
  SG2 = 'sg2',
  TR1 = 'tr1',
  TW2 = 'tw2',
  VN2 = 'vn2',
}

/** Les routes régionales de l'API Riot (Account-V1 et Match-V5 passent par elles). */
export enum RegionalRouteEnum {
  AMERICAS = 'americas',
  ASIA = 'asia',
  EUROPE = 'europe',
  SEA = 'sea',
}

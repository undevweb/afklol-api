/** Un compte Riot déjà trouvé par une recherche, gardé pour la saisie assistée. */
export interface RiotAccountRecordInterface {
  id?: string;
  puuid?: string;
  gameName?: string;
  tagLine?: string;
  /** `gameName` en minuscules : sert à la recherche par préfixe. */
  nameKey?: string;
  platform?: string;
  profileIconId?: number | null;
  summonerLevel?: number | null;
  /** Dernière lecture du profil (icône, niveau) chez Riot. */
  profileFetchedAt?: Date | null;
  lastSeenAt?: Date;
  createdAt?: Date;
}

/** Ce que l'autocomplétion rend : un Riot ID, jamais le puuid. */
export interface PlayerSuggestionInterface {
  gameName: string;
  tagLine: string;
  platform: string;
  profileIconId: number | null;
  summonerLevel: number | null;
}

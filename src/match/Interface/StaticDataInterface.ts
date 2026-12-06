/** Noms et images de Data Dragon pour dessiner les identifiants d'une partie (objets, sorts, runes). */
export interface StaticDataInterface {
  version: string;
  summoners: Record<number, { name: string; image: string }>;
  /** Runes et styles de runes ; `icon` est un chemin sous `https://ddragon.leagueoflegends.com/cdn/img/`. */
  runes: Record<number, { name: string; icon: string }>;
  items: Record<number, { name: string; gold: number }>;
}

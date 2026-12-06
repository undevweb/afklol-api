export interface TimelinePlayerFrameInterface {
  participantId: number;
  x: number;
  y: number;
  gold: number;
  level: number;
  cs: number;
  xp: number;
  currentGold: number;
}

/** Une image par minute : la position et l'état de chacun des 10 joueurs. */
export interface TimelineFrameInterface {
  /** Millisecondes depuis le début de la partie. */
  t: number;
  players: TimelinePlayerFrameInterface[];
}

export type TimelineEventType =
  | 'CHAMPION_KILL'
  | 'ELITE_MONSTER_KILL'
  | 'BUILDING_KILL'
  | 'TURRET_PLATE_DESTROYED'
  | 'WARD_PLACED'
  | 'WARD_KILL'
  | 'ITEM_PURCHASED'
  | 'ITEM_SOLD'
  | 'ITEM_DESTROYED'
  | 'ITEM_UNDO';

/** Un évènement de la partie ; les champs absents ne concernent pas ce type. `x`/`y` manquent pour les balises. */
export interface TimelineEventInterface {
  t: number;
  type: TimelineEventType;
  x?: number;
  y?: number;
  killerId?: number;
  victimId?: number;
  assistIds?: number[];
  /** Pour un bâtiment : l'équipe qui le perd. Pour un monstre : l'équipe qui le tue. */
  teamId?: number;
  monsterType?: string;
  monsterSubType?: string;
  buildingType?: string;
  towerType?: string;
  laneType?: string;
  wardType?: string;
  /** Pour une balise posée : le joueur qui l'a posée. */
  creatorId?: number;
  /** Évènements d'objets : le joueur, l'objet (achat, vente, consommation) ou l'objet retiré/rendu (annulation). */
  participantId?: number;
  itemId?: number;
  beforeId?: number;
  afterId?: number;
}

export interface TimelineInterface {
  matchId: string;
  frames: TimelineFrameInterface[];
  events: TimelineEventInterface[];
}

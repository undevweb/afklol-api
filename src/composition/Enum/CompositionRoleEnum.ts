/** Les cinq postes de la Faille, dans l'ordre où on les affiche. */
export enum CompositionRoleEnum {
  TOP = 'top',
  JUNGLE = 'jungle',
  MID = 'mid',
  BOTTOM = 'bottom',
  SUPPORT = 'support',
}

export const COMPOSITION_ROLES: CompositionRoleEnum[] = Object.values(CompositionRoleEnum);

/** Ce qui rassemble une composition : une région de Runeterra ou un peuple. */
export enum CompositionKindEnum {
  REGION = 'region',
  RACE = 'race',
}

export interface JwtPayloadInterface {
  sub: string;
  username: string;
  roles?: string[];
  /** `refresh` pour un jeton de rafraîchissement : il ne vaut jamais comme jeton d'accès. */
  typ?: string;
}

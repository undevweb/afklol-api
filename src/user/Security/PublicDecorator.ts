import { SetMetadata } from '@nestjs/common';

export const IS_PUBLIC_KEY = 'isPublic';

/**
 * Rend une route accessible sans authentification.
 *
 * Toute l'API exige un jeton par défaut (garde globale) : n'utiliser `@Public()` que pour ce qui doit
 * réellement être ouvert (connexion, inscription, rafraîchissement du jeton, niveau d'accueil…).
 */
export const Public = () => SetMetadata(IS_PUBLIC_KEY, true);

import { IsByteLength, IsEmail, IsNotEmpty, IsOptional, Matches, MaxLength } from 'class-validator';
import { Transform } from 'class-transformer';
import { ApiProperty } from '@nestjs/swagger';
import { SocialNetworkLocalInterface } from '../../Interface/SocialNetworkLocalInterface';

/**
 * Le mot de passe d'un compte local : 8 octets au moins, 72 au plus. `bcrypt` ne lit que les 72 premiers octets :
 * au-delà, deux mots de passe différents seraient pris pour le même sans que personne le sache. Même minimum que la
 * commande d'administration (`AdminAccountService`) et que les pages du front.
 */
export const PASSWORD_MIN_BYTES = 8;
export const PASSWORD_MAX_BYTES = 72;

/** Un pseudo lisible et sans surprise : pas d'espace, pas de « # » (réservé au suffixe d'unicité), pas d'accent. */
export const USERNAME_PATTERN = /^[A-Za-z0-9._-]{3,32}$/;

export class SocialNetworkLocalRegisterDto implements SocialNetworkLocalInterface {
  @ApiProperty({
    description: 'Adresse e-mail (facultative) : confirmation du compte et mot de passe oublié passent par elle',
    required: false,
  })
  // Un champ laissé vide arrive en chaîne vide : c'est « pas d'adresse », pas une adresse invalide.
  @Transform(({ value }: { value: unknown }) => (typeof value === 'string' && value.trim() === '' ? undefined : value))
  @IsOptional()
  @IsEmail()
  @MaxLength(254)
  email?: string;

  @ApiProperty({
    description: 'Pseudo : 3 à 32 caractères (lettres, chiffres, point, tiret, tiret bas)',
    required: true,
  })
  @IsNotEmpty()
  @Matches(USERNAME_PATTERN, { message: 'Pseudo invalide (3 à 32 caractères : lettres, chiffres, . _ -)' })
  username?: string;

  @ApiProperty({
    description: 'Mot de passe',
    minLength: PASSWORD_MIN_BYTES,
    maxLength: PASSWORD_MAX_BYTES,
    required: true,
  })
  @IsNotEmpty()
  @IsByteLength(PASSWORD_MIN_BYTES, PASSWORD_MAX_BYTES, {
    message: `Le mot de passe doit faire entre ${PASSWORD_MIN_BYTES} et ${PASSWORD_MAX_BYTES} octets`,
  })
  password?: string;
}

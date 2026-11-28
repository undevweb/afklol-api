import { ArgumentMetadata } from '@nestjs/common';
import { ChampionPutdto } from '../../../champion/Api/Dto/ChampionPutdto';
import { SkinPutdto } from '../../../champion/Api/Dto/SkinPutdto';
import { ForgotPasswordDto } from '../../../user/Api/Dto/ForgotPasswordDto';
import { ResetPasswordDto } from '../../../user/Api/Dto/ResetPasswordDto';
import { RolePostdto } from '../../../user/Api/Dto/RolePostdto';
import { SocialNetworkLocalLoginDto } from '../../../user/Api/Dto/SocialNetworkLocalLoginDto';
import { SocialNetworkLocalRegisterDto } from '../../../user/Api/Dto/SocialNetworkLocalRegisterDto';
import { UserPutdto } from '../../../user/Api/Dto/UserPutdto';
import { UserRolesPutdto } from '../../../user/Api/Dto/UserRolesPutdto';
import { ParamPagination } from '../Dto/ParamPagination';
import { validationPipeApp } from './validationPipeApp';

/**
 * Le pipe ne saute plus les champs absents (`skipMissingProperties`) : un champ requis qui manque est refusé, et
 * l'optionnel est déclaré avec `@IsOptional()`. Sans cela, `{}` passait la validation de n'importe quel DTO.
 */
const body = (metatype: ArgumentMetadata['metatype']): ArgumentMetadata => ({ type: 'body', metatype });

const validate = (value: unknown, metatype: ArgumentMetadata['metatype']) =>
  validationPipeApp.transform(value, body(metatype));

describe('validationPipeApp', () => {
  beforeAll(() => jest.spyOn(console, 'dir').mockImplementation(() => undefined));
  afterAll(() => jest.restoreAllMocks());

  describe('un corps vide est refusé quand des champs sont requis', () => {
    it.each([
      ['connexion', SocialNetworkLocalLoginDto],
      ['inscription', SocialNetworkLocalRegisterDto],
      ['mot de passe oublié', ForgotPasswordDto],
      ['création de rôle', RolePostdto],
      ['changement de rôles', UserRolesPutdto],
    ])('%s', async (_label, dto) => {
      await expect(validate({}, dto)).rejects.toMatchObject({ response: { success: false } });
    });
  });

  describe('les champs optionnels le restent', () => {
    it.each([
      ['mise à jour du profil', UserPutdto, {}],
      ['mise à jour de champion', ChampionPutdto, {}],
      ['mise à jour d’apparence', SkinPutdto, {}],
      ['pagination', ParamPagination, {}],
      ['inscription sans e-mail', SocialNetworkLocalRegisterDto, { username: 'ada', password: 'un-bon-secret' }],
    ])('%s', async (_label, dto, value) => {
      await expect(validate(value, dto)).resolves.toBeDefined();
    });
  });

  describe('mot de passe et pseudo des comptes locaux', () => {
    const ok = { username: 'ada.lovelace', password: 'un-bon-secret' };

    it('refuse un mot de passe de moins de 8 octets, à l’inscription comme à la réinitialisation', async () => {
      await expect(validate({ ...ok, password: 'court' }, SocialNetworkLocalRegisterDto)).rejects.toBeDefined();
      await expect(validate({ token: 't', password: 'court' }, ResetPasswordDto)).rejects.toBeDefined();
      await expect(validate({ token: 't', password: 'un-bon-secret' }, ResetPasswordDto)).resolves.toBeDefined();
    });

    it('refuse plus de 72 octets (bcrypt ne lit pas au-delà) en comptant les octets, pas les caractères', async () => {
      await expect(validate({ ...ok, password: 'a'.repeat(72) }, SocialNetworkLocalRegisterDto)).resolves.toBeDefined();
      await expect(validate({ ...ok, password: 'a'.repeat(73) }, SocialNetworkLocalRegisterDto)).rejects.toBeDefined();
      // 40 « é » = 80 octets
      await expect(validate({ ...ok, password: 'é'.repeat(40) }, SocialNetworkLocalRegisterDto)).rejects.toBeDefined();
    });

    it('refuse un pseudo avec espace, « # », accent ou de longueur hors 3 à 32', async () => {
      for (const username of ['a b c', 'ada#1234', 'adé', 'ab', 'a'.repeat(33)]) {
        await expect(validate({ ...ok, username }, SocialNetworkLocalRegisterDto)).rejects.toBeDefined();
      }
    });

    it('refuse une adresse e-mail invalide mais accepte l’absence d’e-mail', async () => {
      await expect(validate({ ...ok, email: 'pas-une-adresse' }, SocialNetworkLocalRegisterDto)).rejects.toBeDefined();
      await expect(validate({ ...ok, email: 'ada@example.com' }, SocialNetworkLocalRegisterDto)).resolves.toBeDefined();
    });
  });

  it('refuse une ligne inconnue ou vide', async () => {
    await expect(validate({ lanes: ['jungle', 'mid'] }, ChampionPutdto)).resolves.toBeDefined();
    await expect(validate({ lanes: ['pas-une-ligne'] }, ChampionPutdto)).rejects.toMatchObject({
      response: { errors: { lanes: expect.any(Array) } },
    });
    await expect(validate({ lanes: [] }, ChampionPutdto)).rejects.toBeDefined();
  });

  it('refuse une valeur hors bornes', async () => {
    await expect(validate({ priceRP: -1 }, ChampionPutdto)).rejects.toBeDefined();
    await expect(validate({ price: 1350.5 }, SkinPutdto)).rejects.toBeDefined();
  });

  it('refuse un rôle inconnu', async () => {
    await expect(validate({ roles: ['SUPERUSER'] }, UserRolesPutdto)).rejects.toBeDefined();
    await expect(validate({ roles: ['MEMBER'] }, UserRolesPutdto)).resolves.toBeDefined();
  });

  it('refuse un champ inconnu (forbidNonWhitelisted)', async () => {
    await expect(validate({ priceRP: 975, isAdmin: true }, ChampionPutdto)).rejects.toBeDefined();
  });
});

import { ApiTags } from '@nestjs/swagger';
import { Body, Controller, Get, Param, Post, Req, Res, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { TokenService } from '../../Service/TokenService';
import { UserInterface } from '../../Interface/UserInterface';
import { RateLimiterService } from '../../Service/RateLimiterService';
import { WinstonLogger } from '../../../logger/winston-logger';
import { SocialNetworkLocalLoginDto } from '../Dto/SocialNetworkLocalLoginDto';
import { SocialNetworkLocalRegisterDto } from '../Dto/SocialNetworkLocalRegisterDto';
import { ForgotPasswordDto } from '../Dto/ForgotPasswordDto';
import { ResetPasswordDto } from '../Dto/ResetPasswordDto';
import { SocialNetworkLocalManager } from '../../Manager/SocialNetworkLocalManager';
import type { Request, Response } from 'express';
import { Public } from '../../Security/PublicDecorator';
import { tooManyRequests } from '../../Function/tooManyRequests';

const MINUTE = 60_000;

/** Essais de mot de passe ratés d'un même identifiant avant blocage, et durée du blocage. */
export const LOGIN_MAX_FAILURES = 10;
export const LOGIN_BLOCK_MS = 15 * MINUTE;
/** Un courrier « mot de passe oublié » par adresse et par minute : la route ne doit pas servir à inonder une boîte. */
export const FORGOT_PASSWORD_COOLDOWN_MS = MINUTE;
/** Créations de compte par adresse IP et par heure (seulement si `TRUST_PROXY` est posé, voir `registerKey`). */
export const REGISTER_MAX_PER_IP = 10;
export const REGISTER_WINDOW_MS = 60 * MINUTE;

@ApiTags('Auth')
@Controller('auth')
export class SocialNetworkLocalController {
  constructor(
    private readonly manager: SocialNetworkLocalManager,
    private tokenService: TokenService,
    private readonly limiter: RateLimiterService,
    private readonly config: ConfigService,
    protected readonly logger: WinstonLogger,
  ) {}

  /**
   * Connexion par identifiant et mot de passe. Après `LOGIN_MAX_FAILURES` échecs sur un même identifiant, il est bloqué
   * `LOGIN_BLOCK_MS` (même avec le bon mot de passe) : on freine l'essai en série sans dépendre de l'adresse IP.
   */
  @Public()
  @Post('/local/login')
  async login(
    @Res({ passthrough: true }) res: Response,
    @Body() socialNetworkLocalLoginDto: SocialNetworkLocalLoginDto,
  ) {
    const key = `login:${(socialNetworkLocalLoginDto.username ?? '').trim().toLowerCase()}`;

    if (this.limiter.isBlocked(key, LOGIN_MAX_FAILURES, LOGIN_BLOCK_MS)) {
      throw tooManyRequests('TOO_MANY_ATTEMPTS');
    }

    let user: UserInterface;

    try {
      user = await this.manager.login(socialNetworkLocalLoginDto);
    } catch (error) {
      if (error instanceof UnauthorizedException) {
        this.limiter.consume(key, LOGIN_MAX_FAILURES, LOGIN_BLOCK_MS);
      }

      throw error;
    }

    this.limiter.reset(key);

    return await this.tokenService.generateTokensRes(user, res);
  }

  @Public()
  @Post('local/register')
  public async post(
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
    @Body() socialNetworkLocalRegisterDto: SocialNetworkLocalRegisterDto,
  ) {
    const key = this.registerKey(req);

    if (key && !this.limiter.consume(key, REGISTER_MAX_PER_IP, REGISTER_WINDOW_MS)) {
      throw tooManyRequests('TOO_MANY_REGISTRATIONS');
    }

    const user = await this.manager.register(socialNetworkLocalRegisterDto);
    await this.tokenService.generateTokensRes(user, res);
    return user ? { success: true } : { success: false };
  }

  @Public()
  @Get('local/confirm/:token')
  public async confirm(@Param('token') token: string) {
    const confirmed = await this.manager.confirmEmail(token);
    return { success: confirmed };
  }

  @Public()
  @Post('local/forgot-password')
  public async forgotPassword(@Body() dto: ForgotPasswordDto) {
    // Un seul courrier par adresse et par minute ; au-delà on répond pareil, sans rien envoyer.
    if (this.limiter.consume(`forgot:${dto.email!.trim().toLowerCase()}`, 1, FORGOT_PASSWORD_COOLDOWN_MS)) {
      await this.manager.forgotPassword(dto.email!);
    }

    // Toujours success:true, qu'un compte existe ou non avec cet email
    return { success: true };
  }

  @Public()
  @Post('local/reset-password')
  public async resetPassword(@Body() dto: ResetPasswordDto) {
    const reset = await this.manager.resetPassword(dto.token!, dto.password!);
    return { success: reset };
  }

  /**
   * La clé de limitation des inscriptions : l'adresse IP du demandeur, **seulement si l'API sait la lire**
   * (`TRUST_PROXY` posé : nombre de proxys devant elle, 1 derrière Traefik). Sans cela, derrière le proxy, tous les
   * joueurs auraient la même adresse et le quota d'un seul bloquerait tout le monde : mieux vaut ne pas limiter.
   */
  private registerKey(req: Request): string | null {
    return this.config.get('TRUST_PROXY') && req.ip ? `register:${req.ip}` : null;
  }
}

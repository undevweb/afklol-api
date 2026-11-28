import { AdminAccountService } from './AdminAccountService';
import { EmailChangeService } from './EmailChangeService';
import { EmailVerificationService } from './EmailVerificationService';
import { EncrDecrService } from './EncrDecrService';
import { TokenService } from './TokenService';
import { MailService } from './MailService';
import { PasswordCheckService } from './PasswordCheckService';
import { RateLimiterService } from './RateLimiterService';
import { SessionRevocationService } from './SessionRevocationService';
import { SocialAccountService } from './SocialAccountService';
import { SocialProviderRegistryService } from './SocialProviderRegistryService';

export const SERVICES = [
  AdminAccountService,
  EmailChangeService,
  EmailVerificationService,
  EncrDecrService,
  TokenService,
  MailService,
  PasswordCheckService,
  RateLimiterService,
  SessionRevocationService,
  SocialAccountService,
  SocialProviderRegistryService,
];

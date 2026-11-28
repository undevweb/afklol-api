import { UserClearInterface } from './UserClearInterface';

export interface TokensInterface {
  accessToken: string;
  refreshToken: string;
  user: UserClearInterface;
}

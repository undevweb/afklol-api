import { IsOptional, IsString } from 'class-validator';

export class UserPutdto {
  @IsOptional()
  @IsString()
  username?: string;
}

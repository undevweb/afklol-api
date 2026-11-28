import { IsByteLength, IsNotEmpty } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class SocialNetworkLocalLoginDto {
  @ApiProperty({
    description: 'Name of the user',
    required: true,
  })
  @IsNotEmpty()
  username?: string;

  @ApiProperty({
    description: 'Password of the user',
    minLength: 3,
    required: true,
  })
  @IsNotEmpty()
  @IsByteLength(3)
  password?: string;
}

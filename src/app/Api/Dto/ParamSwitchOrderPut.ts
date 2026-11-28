import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsUUID } from 'class-validator';

export class ParamSwitchOrderPut {
  @ApiProperty({
    description: '',
    required: true,
  })
  @IsNotEmpty({ message: `L'id doit être renseigné` })
  @IsUUID('all', { message: `L'id n'est pas au bon format`, each: true })
  parentId?: string;

  @ApiProperty({
    description: '',
    required: true,
  })
  @IsNotEmpty({ message: `L'id doit être renseigné` })
  @IsUUID('all', { message: `L'id n'est pas au bon format`, each: true })
  id?: string;

  @ApiProperty({
    description: '',
    required: true,
  })
  @IsNotEmpty({ message: `Le delta doit être renseigné` })
  delta?: number;
}

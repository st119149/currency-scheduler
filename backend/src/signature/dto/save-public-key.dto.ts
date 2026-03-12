import { IsString } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class SavePublicKeyDto {
  @ApiProperty({ example: '-----BEGIN PUBLIC KEY-----\n...' })
  @IsString()
  publicKey: string;
}

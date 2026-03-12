import { IsString } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class VerifyClientDto {
  @ApiProperty({ example: 'My signed message' })
  @IsString()
  message: string;

  @ApiProperty({ example: 'base64-encoded-signature' })
  @IsString()
  signature: string;

  @ApiProperty({ example: '-----BEGIN PUBLIC KEY-----\n...' })
  @IsString()
  publicKey: string;
}

import { IsString } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class SignMessageDto {
  @ApiProperty({ example: 'Hello, this is my message' })
  @IsString()
  message: string;

  @ApiProperty({ example: 'base64-encoded-signature' })
  @IsString()
  signature: string;
}

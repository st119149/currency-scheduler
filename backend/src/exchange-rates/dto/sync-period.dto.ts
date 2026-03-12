import { IsString, IsOptional, IsArray } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class SyncPeriodDto {
  @ApiProperty({ example: '2024-01-01' })
  @IsString()
  startDate: string;

  @ApiProperty({ example: '2024-12-31' })
  @IsString()
  endDate: string;

  @ApiPropertyOptional({ example: ['USD', 'EUR', 'GBP'] })
  @IsOptional()
  @IsArray()
  currencies?: string[];
}

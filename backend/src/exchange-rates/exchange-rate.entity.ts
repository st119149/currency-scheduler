import { Entity, PrimaryGeneratedColumn, Column, Index, CreateDateColumn } from 'typeorm';
import { ApiProperty } from '@nestjs/swagger';

@Entity('exchange_rates')
@Index(['currency', 'date'], { unique: true })
export class ExchangeRate {
  @PrimaryGeneratedColumn()
  id: number;

  @ApiProperty({ example: 'USD' })
  @Column()
  currency: string;

  @ApiProperty({ example: 'US dollar' })
  @Column({ nullable: true })
  currencyName: string;

  @ApiProperty({ example: '2024-01-15' })
  @Column({ type: 'date' })
  date: string;

  @ApiProperty({ example: 22.5 })
  @Column({ type: 'decimal', precision: 10, scale: 4 })
  rate: number;

  @ApiProperty({ example: 1 })
  @Column({ default: 1 })
  amount: number;

  @ApiProperty()
  @CreateDateColumn()
  syncedAt: Date;
}

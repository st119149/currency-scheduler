import { Module, OnModuleInit } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ScheduleModule } from '@nestjs/schedule';
import { AuthModule } from './auth/auth.module';
import { UsersModule } from './users/users.module';
import { SignatureModule } from './signature/signature.module';
import { ExchangeRatesModule } from './exchange-rates/exchange-rates.module';
import { User } from './users/user.entity';
import { ExchangeRate } from './exchange-rates/exchange-rate.entity';
import { UsersService } from './users/users.service';

@Module({
  imports: [
    TypeOrmModule.forRoot({
      type: 'postgres',
      host: process.env.DB_HOST || 'localhost',
      port: parseInt(process.env.DB_PORT) || 5432,
      username: process.env.DB_USER || 'postgres',
      password: process.env.DB_PASSWORD || 'postgres',
      database: process.env.DB_NAME || 'appdb',
      entities: [User, ExchangeRate],
      synchronize: true,
      retryAttempts: 10,
      retryDelay: 3000,
    }),
    ScheduleModule.forRoot(),
    AuthModule,
    UsersModule,
    SignatureModule,
    ExchangeRatesModule,
  ],
})
export class AppModule implements OnModuleInit {
  constructor(private readonly usersService: UsersService) {}

  async onModuleInit() {
    await this.usersService.ensureAdminExists();
  }
}

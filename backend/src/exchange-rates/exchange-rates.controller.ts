import { Controller, Get, Post, Query, Body, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth, ApiQuery, ApiResponse } from '@nestjs/swagger';
import { ExchangeRatesService } from './exchange-rates.service';
import { SyncPeriodDto } from './dto/sync-period.dto';
import { ReportQueryDto } from './dto/report-query.dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../auth/roles.guard';
import { Roles } from '../auth/roles.decorator';
import { UserRole } from '../users/user.entity';

@ApiTags('exchange-rates')
@ApiBearerAuth('JWT-auth')
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('api/exchange-rates')
export class ExchangeRatesController {
  constructor(private readonly service: ExchangeRatesService) {}

  @Get('latest')
  @Roles(UserRole.ADMIN, UserRole.MODERATOR, UserRole.VIEWER)
  @ApiOperation({ summary: 'Get latest synced exchange rates' })
  getLatest() {
    return this.service.getLatestRates();
  }

  @Get('currencies')
  @Roles(UserRole.ADMIN, UserRole.MODERATOR, UserRole.VIEWER)
  @ApiOperation({ summary: 'Get configured currencies for sync' })
  getCurrencies() {
    return { currencies: this.service.getSyncCurrencies() };
  }

  @Post('sync/daily')
  @Roles(UserRole.ADMIN, UserRole.MODERATOR)
  @ApiOperation({ summary: 'Trigger daily sync manually (admin, moderator)' })
  @ApiResponse({ status: 201, description: 'Returns count of synced rates' })
  syncDaily() {
    return this.service.syncDaily();
  }

  @Post('sync/period')
  @Roles(UserRole.ADMIN, UserRole.MODERATOR)
  @ApiOperation({ summary: 'Sync exchange rates for a date range (admin, moderator)' })
  @ApiResponse({ status: 201, description: 'Returns count of synced rates' })
  syncPeriod(@Body() dto: SyncPeriodDto) {
    return this.service.syncPeriod(dto.startDate, dto.endDate, dto.currencies);
  }

  @Get('report')
  @Roles(UserRole.ADMIN, UserRole.MODERATOR, UserRole.VIEWER)
  @ApiOperation({ summary: 'Get exchange rate report for period (all roles)' })
  @ApiQuery({ name: 'startDate', example: '2024-01-01' })
  @ApiQuery({ name: 'endDate', example: '2024-12-31' })
  @ApiQuery({ name: 'currencies', example: 'USD,EUR,GBP', description: 'Comma-separated currencies' })
  @ApiResponse({ status: 200, description: 'Returns min/max/avg for each currency' })
  getReport(@Query() query: ReportQueryDto) {
    const currencies = query.currencies
      ? query.currencies.split(',').map(c => c.trim().toUpperCase())
      : this.service.getSyncCurrencies();
    return this.service.getReport(query.startDate, query.endDate, currencies);
  }
}

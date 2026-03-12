import { Injectable, Logger } from '@nestjs/common';
import { Cron } from '@nestjs/schedule';
import { ExchangeRatesService } from './exchange-rates.service';

@Injectable()
export class ExchangeRatesScheduler {
  private readonly logger = new Logger(ExchangeRatesScheduler.name);

  constructor(private readonly exchangeRatesService: ExchangeRatesService) {}

  // Configurable via SYNC_CRON env variable, default: every day at 00:01
  @Cron(process.env.SYNC_CRON || '1 0 * * *')
  async handleDailySync() {
    this.logger.log('Scheduled daily sync triggered');
    try {
      const result = await this.exchangeRatesService.syncDaily();
      this.logger.log(`Daily sync completed: ${result.synced} rates for ${result.date}`);
    } catch (error) {
      this.logger.error(`Daily sync failed: ${error.message}`);
    }
  }
}

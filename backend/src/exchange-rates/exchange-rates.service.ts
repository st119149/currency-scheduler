import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, Between } from 'typeorm';
import axios from 'axios';
import { ExchangeRate } from './exchange-rate.entity';

// Configurable currencies list (can be moved to env/config)
const DEFAULT_CURRENCIES = (process.env.SYNC_CURRENCIES || 'USD,EUR,GBP,JPY,CHF,PLN,HUF').split(',');

@Injectable()
export class ExchangeRatesService {
  private readonly logger = new Logger(ExchangeRatesService.name);

  constructor(
    @InjectRepository(ExchangeRate)
    private ratesRepository: Repository<ExchangeRate>,
  ) {}

  private formatDate(date: Date): string {
    const d = date.getDate().toString().padStart(2, '0');
    const m = (date.getMonth() + 1).toString().padStart(2, '0');
    const y = date.getFullYear();
    return `${d}.${m}.${y}`;
  }

  private parseIsoDate(date: Date): string {
    return date.toISOString().split('T')[0];
  }

  async fetchDailyRates(date: Date, currencies?: string[]): Promise<ExchangeRate[]> {
    const targetCurrencies = currencies || DEFAULT_CURRENCIES;
    const dateStr = this.formatDate(date);
    const url = `https://www.cnb.cz/en/financial_markets/foreign_exchange_market/exchange_rate_fixing/daily.txt?date=${dateStr}`;

    try {
      const response = await axios.get(url, { timeout: 10000 });
      return this.parseAndSave(response.data, this.parseIsoDate(date), targetCurrencies);
    } catch (error) {
      this.logger.warn(`Failed to fetch rates for ${dateStr}: ${error.message}`);
      return [];
    }
  }

  async fetchYearRates(year: number, currencies?: string[]): Promise<ExchangeRate[]> {
    const targetCurrencies = currencies || DEFAULT_CURRENCIES;
    const url = `https://www.cnb.cz/en/financial_markets/foreign_exchange_market/exchange_rate_fixing/year.txt?year=${year}`;

    try {
      const response = await axios.get(url, { timeout: 15000 });
      return this.parseYearData(response.data, targetCurrencies);
    } catch (error) {
      this.logger.warn(`Failed to fetch year ${year} rates: ${error.message}`);
      return [];
    }
  }

  private parseCnbLine(line: string): { currency: string; name: string; amount: number; rate: number } | null {
    const parts = line.split('|');
    if (parts.length < 5) return null;
    try {
      return {
        name: parts[0].trim(),
        currency: parts[3].trim(),
        amount: parseInt(parts[2].trim()),
        rate: parseFloat(parts[4].trim().replace(',', '.')),
      };
    } catch {
      return null;
    }
  }

  private async parseAndSave(data: string, dateStr: string, currencies: string[]): Promise<ExchangeRate[]> {
    const lines = data.split('\n');
    const saved: ExchangeRate[] = [];

    for (const line of lines) {
      if (!line.trim() || line.startsWith('#') || line.includes('Country')) continue;
      const parsed = this.parseCnbLine(line);
      if (!parsed) continue;
      if (!currencies.includes(parsed.currency)) continue;

      // Calculate rate for 1 unit
      const ratePerUnit = parsed.rate / parsed.amount;

      try {
        const existing = await this.ratesRepository.findOne({
          where: { currency: parsed.currency, date: dateStr },
        });

        if (!existing) {
          const rate = this.ratesRepository.create({
            currency: parsed.currency,
            currencyName: parsed.name,
            date: dateStr,
            rate: ratePerUnit,
            amount: 1,
          });
          saved.push(await this.ratesRepository.save(rate));
        }
      } catch (e) {
        this.logger.warn(`Skip duplicate ${parsed.currency} ${dateStr}`);
      }
    }
    return saved;
  }

  private async parseYearData(data: string, currencies: string[]): Promise<ExchangeRate[]> {
    const lines = data.split('\n');
    if (lines.length < 2) return [];

    // Header line: date|USD|EUR|...
    const headerLine = lines[0]; // first line has currency codes
    if (!headerLine) return [];

    const headers = headerLine.split('|').map(h => h.trim());
    const saved: ExchangeRate[] = [];

    for (let i = 1; i < lines.length; i++) {
      const line = lines[i].trim();
      if (!line) continue;
      const values = line.split('|');
      const dateRaw = values[0]?.trim();
      if (!dateRaw) continue;

      // Parse DD.MM.YYYY
      const parts = dateRaw.split('.');
      if (parts.length !== 3) continue;
      const dateStr = `${parts[2]}-${parts[1].padStart(2, '0')}-${parts[0].padStart(2, '0')}`;

      for (let j = 1; j < headers.length; j++) {
        const currencyHeader = headers[j];
        if (!currencyHeader) continue;

        // Format: "amount currency" e.g. "1 USD" or "100 JPY"
        const headerParts = currencyHeader.split(' ');
        const amount = parseInt(headerParts[0]) || 1;
        const currency = headerParts[1];

        if (!currency || !currencies.includes(currency)) continue;

        const rateStr = values[j]?.trim().replace(',', '.');
        if (!rateStr || rateStr === '') continue;

        const rate = parseFloat(rateStr);
        if (isNaN(rate)) continue;

        const ratePerUnit = rate / amount;

        try {
          const existing = await this.ratesRepository.findOne({
            where: { currency, date: dateStr },
          });
          if (!existing) {
            const entity = this.ratesRepository.create({ currency, date: dateStr, rate: ratePerUnit, amount: 1 });
            saved.push(await this.ratesRepository.save(entity));
          }
        } catch {
          // skip duplicates
        }
      }
    }
    return saved;
  }

  async syncDaily(currencies?: string[]): Promise<{ synced: number; date: string }> {
    this.logger.log('Starting daily sync...');
    const today = new Date();
    const rates = await this.fetchDailyRates(today, currencies);
    this.logger.log(`Daily sync done: ${rates.length} rates saved`);
    return { synced: rates.length, date: this.parseIsoDate(today) };
  }

  async syncPeriod(
    startDate: string,
    endDate: string,
    currencies?: string[],
  ): Promise<{ synced: number; days: number }> {
    const start = new Date(startDate);
    const end = new Date(endDate);
    let total = 0;
    let days = 0;

    // If period is a full year, use year endpoint for efficiency
    const current = new Date(start);
    const yearsProcessed = new Set<number>();

    while (current <= end) {
      const year = current.getFullYear();
      if (!yearsProcessed.has(year)) {
        this.logger.log(`Syncing year ${year}...`);
        const rates = await this.fetchYearRates(year, currencies);
        total += rates.length;
        yearsProcessed.add(year);
      }
      current.setFullYear(current.getFullYear() + 1);
      days++;
    }

    this.logger.log(`Period sync done: ${total} rates for ${yearsProcessed.size} years`);
    return { synced: total, days: yearsProcessed.size };
  }

  async getReport(
    startDate: string,
    endDate: string,
    currencies: string[],
  ): Promise<any> {
    const report: Record<string, any> = {};

    for (const currency of currencies) {
      const rates = await this.ratesRepository.find({
        where: {
          currency,
          date: Between(startDate, endDate) as any,
        },
        order: { date: 'ASC' },
      });

      if (rates.length === 0) {
        report[currency] = { min: null, max: null, avg: null, dataPoints: 0 };
        continue;
      }

      const values = rates.map(r => parseFloat(r.rate as any));
      const min = Math.min(...values);
      const max = Math.max(...values);
      const avg = values.reduce((a, b) => a + b, 0) / values.length;

      report[currency] = {
        min: parseFloat(min.toFixed(4)),
        max: parseFloat(max.toFixed(4)),
        avg: parseFloat(avg.toFixed(4)),
        dataPoints: values.length,
        startDate,
        endDate,
      };
    }

    return { period: { startDate, endDate }, currencies: report };
  }

  async getLatestRates(): Promise<ExchangeRate[]> {
    // Get the most recent date in DB and return those rates
    const latest = await this.ratesRepository
      .createQueryBuilder('r')
      .select('MAX(r.date)', 'maxDate')
      .getRawOne();

    if (!latest?.maxDate) return [];

    return this.ratesRepository.find({ where: { date: latest.maxDate } });
  }

  getSyncCurrencies(): string[] {
    return DEFAULT_CURRENCIES;
  }
}

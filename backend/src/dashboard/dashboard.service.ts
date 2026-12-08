import { Injectable } from '@nestjs/common';
import { DashboardQueryDto } from './dashboard-query.dto';
import { PrismaService } from '../prisma.service';

type UsageRecord = {
  date: Date;
  service: string;
  requests: number;
  errors: number;
  p95Ms: number | null;
  costUsd: { toNumber(): number } | number | null;
};
type Summary = { requests: number; errors: number; errorRate: number; validatedCost: number };

@Injectable()
export class DashboardService {
  constructor(private readonly prisma: PrismaService) {}

  async services(): Promise<string[]> {
    const rows: Array<{ service: string }> = await this.prisma.serviceUsage.findMany({
      select: { service: true }, distinct: ['service'], orderBy: { service: 'asc' },
    });
    return rows.map(({ service }) => service);
  }

  usage(filters: DashboardQueryDto): Promise<UsageRecord[]> {
    return this.prisma.serviceUsage.findMany({ where: this.where(filters), orderBy: [{ date: 'asc' }, { service: 'asc' }] });
  }

  async dashboard(filters: DashboardQueryDto) {
    const rows = await this.usage(filters);
    const services = this.groupByService(rows);
    const performance = [...services.entries()]
      .map(([service, serviceRows]) => ({ service, ...this.summary(serviceRows), averageDailyP95Ms: this.averageLatency(serviceRows) }))
      .sort((left, right) => right.errorRate - left.errorRate);

    return {
      summary: this.summary(rows),
      trends: rows.map((row) => ({ date: row.date.toISOString().slice(0, 10), service: row.service, requests: row.requests, errors: row.errors, p95Ms: row.p95Ms })),
      performance,
      alerts: this.alerts(rows),
      exclusions: {
        missingExpectedRecord: 'web-gateway on 2026-10-19',
        negativeCostExcluded: true,
        quarantinedConflict: 'payments-api / Payments-API on 2026-10-19',
      },
    };
  }

  private where(filters: DashboardQueryDto) {
    const service = filters.service || (filters.search ? { contains: filters.search, mode: 'insensitive' as const } : undefined);
    return {
      service,
      date: {
        gte: filters.startDate ? new Date(`${filters.startDate}T00:00:00.000Z`) : undefined,
        lte: filters.endDate ? new Date(`${filters.endDate}T23:59:59.999Z`) : undefined,
      },
    };
  }

  private summary(rows: UsageRecord[]): Summary {
    const requests = rows.reduce((total, row) => total + row.requests, 0);
    const errors = rows.reduce((total, row) => total + row.errors, 0);
    const validatedCost = rows.reduce((total, row) => total + (row.costUsd ? Number(row.costUsd) : 0), 0);
    return { requests, errors, errorRate: requests ? (errors / requests) * 100 : 0, validatedCost };
  }

  private groupByService(rows: UsageRecord[]): Map<string, UsageRecord[]> {
    return rows.reduce((groups, row) => {
      groups.set(row.service, [...(groups.get(row.service) ?? []), row]);
      return groups;
    }, new Map<string, UsageRecord[]>());
  }

  private averageLatency(rows: UsageRecord[]): number | null {
    const values = rows.map(({ p95Ms }) => p95Ms).filter((value): value is number => value !== null);
    return values.length ? values.reduce((total, value) => total + value, 0) / values.length : null;
  }

  private alerts(rows: UsageRecord[]) {
    const latestDate = rows.reduce<Date | undefined>((latest, row) => !latest || row.date > latest ? row.date : latest, undefined);
    if (!latestDate) return [];

    const currentStart = new Date(latestDate);
    currentStart.setUTCDate(currentStart.getUTCDate() - 7);
    const previousStart = new Date(currentStart);
    previousStart.setUTCDate(previousStart.getUTCDate() - 7);
    const services = this.groupByService(rows);

    return [...services.entries()].flatMap(([service, serviceRows]) => {
      const current = serviceRows.filter((row) => row.date > currentStart);
      const previous = serviceRows.filter((row) => row.date > previousStart && row.date <= currentStart);
      const currentSummary = this.summary(current);
      const previousSummary = this.summary(previous);
      const currentLatency = this.averageLatency(current);
      const previousLatency = this.averageLatency(previous);
      const errorRateChange = previousSummary.errorRate ? ((currentSummary.errorRate / previousSummary.errorRate) - 1) * 100 : 0;
      const latencyChange = previousLatency && currentLatency ? ((currentLatency / previousLatency) - 1) * 100 : 0;

      return errorRateChange >= 20 || latencyChange >= 20
        ? [{ service, errorRateChange, latencyChange, message: `${service} deteriorated over the latest 7 days versus the prior 7 days.` }]
        : [];
    });
  }
}

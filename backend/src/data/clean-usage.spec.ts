import { cleanUsage } from './clean-usage';

describe('cleanUsage', () => {
  const base = { date: '2026-10-01', service: 'payments-api', region: 'ap-south-1', requests: 10, errors: 1, p95_ms: null, cost_usd: 5 };

  it('removes exact duplicates and preserves null latency', () => {
    const result = cleanUsage([base, { ...base }]);

    expect(result.valid).toHaveLength(1);
    expect(result.valid[0].p95Ms).toBeNull();
    expect(result.duplicateCount).toBe(1);
  });

  it('quarantines conflicting case-normalized records and excludes negative cost', () => {
    const result = cleanUsage([base, { ...base, service: 'Payments-API', requests: 11 }, { ...base, date: '2026-10-02', service: 'search', cost_usd: -3 }]);

    expect(result.quarantined).toHaveLength(2);
    expect(result.valid[0].costUsd).toBeNull();
  });
});

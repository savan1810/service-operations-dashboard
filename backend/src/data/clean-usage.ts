export type RawUsage = {
  date: string;
  service: string;
  region: string;
  requests: number;
  errors: number;
  p95_ms: number | null;
  cost_usd: number;
};

export type CleanUsage = {
  date: string;
  service: string;
  region: string;
  requests: number;
  errors: number;
  p95Ms: number | null;
  costUsd: number | null;
};

export type Quarantine = { reason: string; raw: RawUsage };

export function cleanUsage(rows: RawUsage[]) {
  const fingerprints = new Set<string>();
  const normalizedGroups = new Map<string, RawUsage[]>();
  const duplicates: RawUsage[] = [];

  for (const row of rows) {
    const fingerprint = JSON.stringify(row);
    if (fingerprints.has(fingerprint)) {
      duplicates.push(row);
      continue;
    }

    fingerprints.add(fingerprint);
    const key = `${row.date}|${row.service.toLowerCase()}|${row.region}`;
    normalizedGroups.set(key, [...(normalizedGroups.get(key) ?? []), row]);
  }

  const valid: CleanUsage[] = [];
  const quarantined: Quarantine[] = [];
  for (const group of normalizedGroups.values()) {
    if (group.length > 1) {
      group.forEach((raw) => quarantined.push({ reason: 'Conflicting case-normalized date/service/region record', raw }));
      continue;
    }

    const [row] = group;
    valid.push({
      date: row.date,
      service: row.service.toLowerCase(),
      region: row.region,
      requests: row.requests,
      errors: row.errors,
      p95Ms: row.p95_ms,
      costUsd: row.cost_usd < 0 ? null : row.cost_usd,
    });
  }

  return {
    valid: valid.sort((left, right) => left.date.localeCompare(right.date) || left.service.localeCompare(right.service)),
    quarantined,
    duplicateCount: duplicates.length,
    negativeCostCount: rows.filter((row) => row.cost_usd < 0).length,
  };
}

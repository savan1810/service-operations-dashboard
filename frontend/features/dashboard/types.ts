export type Trend = {
  date: string;
  service: string;
  requests: number;
  errors: number;
  p95Ms: number | null;
};

export type Dashboard = {
  summary: { requests: number; errors: number; errorRate: number; validatedCost: number };
  trends: Trend[];
  performance: Array<{ service: string; requests: number; errorRate: number; validatedCost: number; averageDailyP95Ms: number | null }>;
  alerts: Array<{ service: string; errorRateChange: number; latencyChange: number; message: string }>;
  exclusions: Record<string, string | boolean>;
};

export interface HealthReport {
  status: 'ok';
  service: string;
  version: string;
  uptimeSeconds: number;
  timestamp: string;
}

/** Pure function so the HTTP route stays a thin wrapper. Dependency checks (DB, Redis) arrive in Phase 2. */
export function buildHealthReport(input: {
  service: string;
  version: string;
  startedAt: Date;
  now?: Date;
}): HealthReport {
  const now = input.now ?? new Date();
  return {
    status: 'ok',
    service: input.service,
    version: input.version,
    uptimeSeconds: Math.max(0, Math.floor((now.getTime() - input.startedAt.getTime()) / 1000)),
    timestamp: now.toISOString(),
  };
}

'use client';
import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { label } from '@/lib/format';
import { Card, ErrorState, LoadingRows, PageHeader, Stat } from '@/components/ui';

interface Health {
  status: string;
  uptimeSeconds: number;
  checks: Record<string, { ok: boolean; latencyMs?: number; driver?: string; provider?: string; failedJobs?: number; failedMedia?: number }>;
}

export default function SystemPage() {
  const { data, isLoading, isError, error, dataUpdatedAt } = useQuery({ queryKey: ['system-health'], queryFn: () => api.get<Health>('/admin/system/health'), refetchInterval: 15_000 });
  return (
    <>
      <PageHeader title="System health" description="API, database, cache, storage and background jobs. Refreshes every 15 seconds." />
      {isError && <ErrorState error={error} />}
      {isLoading && <LoadingRows rows={4} />}
      {data && (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-3">
            <Stat label="Overall" value={data.status === 'ok' ? 'Healthy' : 'Degraded'} tone={data.status === 'ok' ? 'ok' : 'bad'} />
            <Stat label="API uptime" value={`${Math.floor(data.uptimeSeconds / 3600)}h ${Math.floor((data.uptimeSeconds % 3600) / 60)}m`} />
            <Stat label="Last checked" value={new Date(dataUpdatedAt).toLocaleTimeString()} />
          </div>
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {Object.entries(data.checks).map(([k, c]) => (
              <Card key={k} title={label(k)}>
                <p className={`text-lg font-semibold ${c.ok ? 'text-emerald-300' : 'text-red-300'}`}>{c.ok ? 'Operational' : 'Unavailable'}</p>
                <dl className="mt-3 space-y-1 text-sm text-muted">
                  {c.latencyMs !== undefined && <div>Latency: {c.latencyMs} ms</div>}
                  {c.driver && <div>Driver: {c.driver}</div>}
                  {c.provider && <div>Provider: {c.provider}</div>}
                  {c.failedJobs !== undefined && <div>Failed jobs: {c.failedJobs}</div>}
                  {c.failedMedia !== undefined && <div>Failed media: {c.failedMedia}</div>}
                </dl>
              </Card>
            ))}
          </div>
          <Card title="Operations">
            <ul className="list-disc space-y-1 pl-5 text-sm text-muted">
              <li>Backups: schedule a daily <code className="text-accent">pg_dump --format=custom</code> of the PostgreSQL database and test restores periodically.</li>
              <li>Cache driver “memory” means Redis is not configured — set REDIS_URL for multi-instance deployments.</li>
              <li>Storage provider “local” is for development only; use S3/R2 in production.</li>
            </ul>
          </Card>
        </div>
      )}
    </>
  );
}

'use client';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { fmtDate, label } from '@/lib/format';
import { Badge, Card, ErrorState, LoadingRows, PageHeader, Stat } from '@/components/ui';

type Counts = { draft: number; published: number; archived: number; scheduled: number };
interface Dashboard {
  content: { celestialBodies: Counts; spacecraft: Counts; documents: Counts; missions: Counts; missionUpdates: Counts; quizzes: Counts; articles: Counts; pages: Counts; publishedByType: Record<string, number> };
  publishing: Counts;
  quiz: { periodDays: number; attempts: number; submitted: number; completionRate: number | null; averageScore: number | null };
  media: Record<string, number>;
  system: { status: string; checks: Record<string, { ok: boolean; latencyMs?: number; driver?: string; provider?: string; failedJobs?: number; failedMedia?: number }> };
}
interface Activity {
  id: string;
  action: string;
  entityType: string;
  entityId: string | null;
  createdAt: string;
  actor: { displayName: string } | null;
}

const CONTENT: [keyof Dashboard['content'], string, string][] = [
  ['celestialBodies', 'Celestial bodies', '/celestial-bodies'],
  ['spacecraft', 'Spacecraft', '/spacecraft'],
  ['documents', 'Rocket Science PDFs', '/documents'],
  ['missions', 'Missions', '/missions'],
  ['missionUpdates', 'Mission updates', '/mission-updates'],
  ['quizzes', 'Quizzes', '/quizzes'],
  ['articles', 'Articles', '/articles'],
  ['pages', 'CMS pages', '/website/pages'],
];

export default function DashboardPage() {
  const d = useQuery({ queryKey: ['dashboard'], queryFn: () => api.get<Dashboard>('/admin/dashboard'), refetchInterval: 60_000 });
  const a = useQuery({ queryKey: ['dashboard', 'activity'], queryFn: () => api.get<Activity[]>('/admin/dashboard/activity?limit=12') });

  return (
    <>
      <PageHeader title="Dashboard" description="Live overview of content, publishing, quiz activity and system health." />
      {d.isError && <ErrorState error={d.error} retry={() => d.refetch()} />}
      {d.isLoading && <LoadingRows rows={6} />}
      {d.data && (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <Stat label="Published planets" value={d.data.content.publishedByType.planet ?? 0} hint={`${d.data.content.celestialBodies.published} celestial bodies live`} />
            <Stat label="Published missions" value={d.data.content.missions.published} hint={`${d.data.content.missionUpdates.published} updates live`} />
            <Stat label="Published quizzes" value={d.data.content.quizzes.published} hint={`${d.data.quiz.attempts} attempts in ${d.data.quiz.periodDays} days`} />
            <Stat label="System" value={d.data.system.status === 'ok' ? 'Healthy' : 'Degraded'} tone={d.data.system.status === 'ok' ? 'ok' : 'bad'} hint="API · database · cache · storage" />
          </div>

          <div className="grid gap-6 xl:grid-cols-3">
            <Card title="Content" description="Records by publishing state" className="xl:col-span-2">
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="text-xs uppercase tracking-wider text-muted">
                    <tr>
                      <th className="pb-2 text-left font-medium">Type</th>
                      <th className="pb-2 text-right font-medium">Published</th>
                      <th className="pb-2 text-right font-medium">Scheduled</th>
                      <th className="pb-2 text-right font-medium">Drafts</th>
                      <th className="pb-2 text-right font-medium">Archived</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line/50">
                    {CONTENT.map(([k, l, href]) => {
                      const c = d.data.content[k] as Counts;
                      return (
                        <tr key={k}>
                          <td className="py-2.5">
                            <Link href={href} className="text-fg hover:text-accent">
                              {l}
                            </Link>
                          </td>
                          <td className="py-2.5 text-right tabular-nums text-emerald-300">{c.published}</td>
                          <td className="py-2.5 text-right tabular-nums text-sky-300">{c.scheduled}</td>
                          <td className="py-2.5 text-right tabular-nums text-muted">{c.draft}</td>
                          <td className="py-2.5 text-right tabular-nums text-muted">{c.archived}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </Card>

            <Card title="Publishing" description="Across all content types">
              <dl className="grid grid-cols-2 gap-4">
                {(['drafts', 'scheduled', 'published', 'archived'] as const).map((k) => (
                  <div key={k} className="rounded-xl bg-elevated/50 p-4">
                    <dt className="text-xs text-muted">{label(k)}</dt>
                    <dd className="mt-1 text-2xl font-semibold tabular-nums text-fg">{d.data.publishing[k === 'drafts' ? 'draft' : k]}</dd>
                  </div>
                ))}
              </dl>
            </Card>
          </div>

          <div className="grid gap-6 xl:grid-cols-3">
            <Card title="Quiz analytics" description={`Last ${d.data.quiz.periodDays} days`} actions={<Link href="/analytics" className="text-xs text-accent">Details →</Link>}>
              <dl className="space-y-3 text-sm">
                <Row k="Attempts started" v={d.data.quiz.attempts} />
                <Row k="Submitted" v={d.data.quiz.submitted} />
                <Row k="Completion rate" v={d.data.quiz.completionRate !== null ? `${d.data.quiz.completionRate}%` : '—'} />
                <Row k="Average score" v={d.data.quiz.averageScore !== null ? `${d.data.quiz.averageScore}%` : '—'} />
              </dl>
            </Card>

            <Card title="System health" actions={<Link href="/settings/system" className="text-xs text-accent">Details →</Link>}>
              <ul className="space-y-3 text-sm">
                {Object.entries(d.data.system.checks).map(([k, c]) => (
                  <li key={k} className="flex items-center justify-between">
                    <span className="flex items-center gap-2 text-fg">
                      <span className={`h-2 w-2 rounded-full ${c.ok ? 'bg-emerald-400' : 'bg-red-400'}`} />
                      {label(k)}
                    </span>
                    <span className="text-xs text-muted">
                      {c.driver ?? c.provider ?? ''}
                      {c.latencyMs !== undefined && ` · ${c.latencyMs} ms`}
                      {c.failedJobs !== undefined && ` · ${c.failedJobs} failed jobs · ${c.failedMedia} failed media`}
                    </span>
                  </li>
                ))}
              </ul>
            </Card>

            <Card title="Recent activity" actions={<Link href="/settings/audit-logs" className="text-xs text-accent">Audit log →</Link>}>
              {a.data?.length ? (
                <ul className="space-y-2.5 text-sm">
                  {a.data.map((x) => (
                    <li key={x.id} className="flex items-start justify-between gap-3">
                      <span className="min-w-0">
                        <Badge tone={x.action.includes('failed') ? 'danger' : x.action.includes('publish') ? 'success' : 'neutral'}>{x.action}</Badge>
                        <span className="ml-2 text-xs text-muted">{x.actor?.displayName ?? 'System'}</span>
                      </span>
                      <span className="shrink-0 text-xs text-muted">{fmtDate(x.createdAt, true)}</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-sm text-muted">No activity yet.</p>
              )}
            </Card>
          </div>
        </div>
      )}
    </>
  );
}

function Row({ k, v }: { k: string; v: React.ReactNode }) {
  return (
    <div className="flex justify-between">
      <dt className="text-muted">{k}</dt>
      <dd className="font-medium tabular-nums text-fg">{v}</dd>
    </div>
  );
}

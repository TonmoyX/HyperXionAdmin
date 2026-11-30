'use client';
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { api } from '@/lib/api';
import { label } from '@/lib/format';
import { Card, ErrorState, LoadingRows, PageHeader, Select, Stat, Table, Td } from '@/components/ui';

interface Analytics {
  periodDays: number;
  quizSummary: { attempts: number; submitted: number; completionRate: number | null; averageScore: number | null };
  quizAttemptsDaily: { day: string; started: number; submitted: number; averageScore: number | null }[];
  topQuizzes: { id: string; title: string; attempts: number; submitted: number; avgScore: number | null; passRate: number | null }[];
  missionStatus: Record<string, number>;
  publicationsDaily: { day: string; count: number }[];
}

export default function AnalyticsPage() {
  const [days, setDays] = useState(30);
  const { data, isLoading, isError, error } = useQuery({ queryKey: ['analytics', days], queryFn: () => api.get<Analytics>(`/admin/analytics?days=${days}`) });
  return (
    <>
      <PageHeader
        title="Analytics"
        description="Aggregated quiz performance and publishing activity."
        actions={
          <Select value={days} onChange={(e) => setDays(Number(e.target.value))} className="w-40" aria-label="Period">
            <option value={7}>Last 7 days</option>
            <option value={30}>Last 30 days</option>
            <option value={90}>Last 90 days</option>
            <option value={365}>Last 12 months</option>
          </Select>
        }
      />
      {isError && <ErrorState error={error} />}
      {isLoading && <LoadingRows rows={6} />}
      {data && (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <Stat label="Quiz attempts" value={data.quizSummary.attempts} />
            <Stat label="Submitted" value={data.quizSummary.submitted} />
            <Stat label="Completion rate" value={data.quizSummary.completionRate !== null ? `${data.quizSummary.completionRate}%` : '—'} />
            <Stat label="Average score" value={data.quizSummary.averageScore !== null ? `${data.quizSummary.averageScore}%` : '—'} />
          </div>
          <Card title="Quiz attempts per day" description="Started (light) vs submitted (bright)">
            <DailyBars rows={data.quizAttemptsDaily} days={data.periodDays} />
          </Card>
          <div className="grid gap-6 xl:grid-cols-3">
            <Card title="Top quizzes" className="xl:col-span-2">
              <Table head={['Quiz', 'Attempts', 'Submitted', 'Avg score', 'Pass rate']}>
                {data.topQuizzes.map((q) => (
                  <tr key={q.id}>
                    <Td className="font-medium text-fg">{q.title}</Td>
                    <Td className="tabular-nums">{q.attempts}</Td>
                    <Td className="tabular-nums">{q.submitted}</Td>
                    <Td className="tabular-nums">{q.avgScore !== null ? `${q.avgScore}%` : '—'}</Td>
                    <Td className="tabular-nums">{q.passRate !== null ? `${q.passRate}%` : '—'}</Td>
                  </tr>
                ))}
              </Table>
            </Card>
            <Card title="Missions by status">
              <ul className="space-y-3">
                {Object.entries(data.missionStatus).map(([k, v]) => {
                  const total = Object.values(data.missionStatus).reduce((a, b) => a + b, 0) || 1;
                  return (
                    <li key={k}>
                      <div className="mb-1 flex justify-between text-sm"><span className="text-fg">{label(k)}</span><span className="tabular-nums text-muted">{v}</span></div>
                      <div className="h-2 overflow-hidden rounded-full bg-elevated"><div className="h-full rounded-full bg-accent" style={{ width: `${(v / total) * 100}%` }} /></div>
                    </li>
                  );
                })}
              </ul>
              <p className="mt-6 text-xs text-muted">{data.publicationsDaily.reduce((s, r) => s + r.count, 0)} publish actions in this period.</p>
            </Card>
          </div>
        </div>
      )}
    </>
  );
}

function DailyBars({ rows, days }: { rows: Analytics['quizAttemptsDaily']; days: number }) {
  const byDay = new Map(rows.map((r) => [r.day.slice(0, 10), r]));
  const series = Array.from({ length: Math.min(days, 90) }, (_, i) => {
    const d = new Date(Date.now() - (Math.min(days, 90) - 1 - i) * 86400000).toISOString().slice(0, 10);
    return { day: d, started: byDay.get(d)?.started ?? 0, submitted: byDay.get(d)?.submitted ?? 0 };
  });
  const max = Math.max(1, ...series.map((s) => s.started));
  if (!rows.length) return <p className="text-sm text-muted">No quiz attempts in this period yet.</p>;
  return (
    <div>
      <div className="flex h-40 items-end gap-[2px]" role="img" aria-label="Daily quiz attempts chart">
        {series.map((s) => (
          <div key={s.day} className="group relative flex h-full flex-1 items-end" title={`${s.day}: ${s.started} started, ${s.submitted} submitted`}>
            <div className="flex w-full flex-col justify-end rounded-t bg-sky-400/25" style={{ height: `${(s.started / max) * 100}%` }}>
              <div className="w-full rounded-t bg-accent" style={{ height: `${s.started ? (s.submitted / s.started) * 100 : 0}%` }} />
            </div>
          </div>
        ))}
      </div>
      <div className="mt-2 flex justify-between text-[11px] text-muted"><span>{series[0]?.day}</span><span>{series.at(-1)?.day}</span></div>
    </div>
  );
}

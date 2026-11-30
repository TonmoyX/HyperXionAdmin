'use client';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { api, qs } from '@/lib/api';
import { useDebounced } from '@/lib/hooks';
import { fmtDate, label } from '@/lib/format';
import type { ContentStatus } from '@/lib/types';
import { Badge, EmptyState, ErrorState, Input, LinkButton, LoadingRows, OpStatusBadge, PageHeader, Pager, Select, StatusBadge, Table, Td, Toolbar } from '@/components/ui';
import { PurgeButton } from '@/components/PurgeButton';

interface Row {
  id: string;
  missionCode: string;
  title: string;
  slug: string;
  missionType: string;
  category: string | null;
  destination: string | null;
  operationalStatus: string;
  publishingStatus: ContentStatus;
  publishedAt: string | null;
  progressPercent: number;
  isFeatured: boolean;
  updatedAt: string;
  _count: { updates: number; roadmap: number; milestones: number };
}

export default function MissionsPage() {
  const [q, setQ] = useState('');
  const [status, setStatus] = useState('');
  const [op, setOp] = useState('');
  const [category, setCategory] = useState('');
  const [page, setPage] = useState(1);
  const dq = useDebounced(q);
  const cats = useQuery({ queryKey: ['missions', 'categories'], queryFn: () => api.get<string[]>('/admin/missions/categories') });
  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['missions', { dq, status, op, category, page }],
    queryFn: () => api.list<Row>(`/admin/missions${qs({ q: dq, status, operationalStatus: op, category, page, limit: 25 })}`),
  });
  return (
    <>
      <PageHeader title="Missions" description="Mission records, operational status, progress and publication." actions={<LinkButton href="/missions/new" variant="primary">+ Add mission</LinkButton>} />
      <Toolbar>
        <Input placeholder="Search title, code, destination…" value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} className="max-w-xs" />
        <Select value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }} className="w-40" aria-label="Publishing">
          <option value="">Any publishing</option>
          <option value="draft">Draft</option>
          <option value="published">Published</option>
          <option value="archived">Archived</option>
        </Select>
        <Select value={op} onChange={(e) => { setOp(e.target.value); setPage(1); }} className="w-40" aria-label="Operational status">
          <option value="">Any status</option>
          {['planned', 'in_progress', 'on_hold', 'completed', 'cancelled'].map((s) => <option key={s} value={s}>{label(s)}</option>)}
        </Select>
        <Select value={category} onChange={(e) => { setCategory(e.target.value); setPage(1); }} className="w-44" aria-label="Category">
          <option value="">All categories</option>
          {cats.data?.map((c) => <option key={c} value={c}>{c}</option>)}
        </Select>
      </Toolbar>
      {isError ? (
        <ErrorState error={error} retry={refetch} />
      ) : isLoading ? (
        <LoadingRows />
      ) : !data?.items.length ? (
        <EmptyState title="No missions found" />
      ) : (
        <>
          <Table head={['Mission', 'Type', 'Status', 'Progress', 'Publishing', 'Content', 'Updated', '']}>
            {data.items.map((m) => (
              <tr key={m.id} className="hover:bg-elevated/30">
                <Td>
                  <Link href={`/missions/${m.id}`} className="font-medium text-fg hover:text-accent">{m.title}</Link>
                  {m.isFeatured && <span className="ml-2"><Badge tone="info">Featured</Badge></span>}
                  <div className="font-mono text-[11px] text-muted">{m.missionCode}{m.destination ? ` · ${m.destination}` : ''}</div>
                </Td>
                <Td className="text-xs text-muted">{label(m.missionType)}</Td>
                <Td><OpStatusBadge status={m.operationalStatus} /></Td>
                <Td>
                  <div className="flex items-center gap-2">
                    <div className="h-1.5 w-20 overflow-hidden rounded-full bg-elevated"><div className="h-full bg-accent" style={{ width: `${m.progressPercent}%` }} /></div>
                    <span className="text-xs tabular-nums text-muted">{m.progressPercent}%</span>
                  </div>
                </Td>
                <Td><StatusBadge status={m.publishingStatus} publishedAt={m.publishedAt} /></Td>
                <Td className="text-xs text-muted">{m._count.updates} updates · {m._count.roadmap} roadmap · {m._count.milestones} milestones</Td>
                <Td className="text-muted">{fmtDate(m.updatedAt)}</Td>
                <Td className="text-right">{<PurgeButton compact label="Delete" entity="mission" id={m.id} />}</Td>
              </tr>
            ))}
          </Table>
          <Pager page={data.meta.page} totalPages={data.meta.totalPages} total={data.meta.total} onPage={setPage} />
        </>
      )}
    </>
  );
}

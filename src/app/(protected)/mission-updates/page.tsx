'use client';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { api, qs } from '@/lib/api';
import { useDebounced } from '@/lib/hooks';
import { fmtDate, label } from '@/lib/format';
import type { ContentStatus } from '@/lib/types';
import { EmptyState, ErrorState, Input, LoadingRows, PageHeader, Pager, Select, StatusBadge, Table, Td, Toolbar } from '@/components/ui';
import { PurgeButton } from '@/components/PurgeButton';

interface Row {
  id: string;
  title: string;
  updateType: string;
  status: ContentStatus;
  eventDate: string | null;
  publishedAt: string | null;
  mission: { id: string; title: string };
  author: { displayName: string } | null;
}

export default function MissionUpdatesPage() {
  const [q, setQ] = useState('');
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const dq = useDebounced(q);
  const { data, isLoading, isError, error, refetch } = useQuery({ queryKey: ['mission-updates', 'all', { dq, status, page }], queryFn: () => api.list<Row>(`/admin/mission-updates${qs({ q: dq, status, page, limit: 25 })}`) });
  return (
    <>
      <PageHeader title="Mission updates" description="All progress reports and announcements across missions. Open a mission to create or edit updates." />
      <Toolbar>
        <Input placeholder="Search titles…" value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} className="max-w-xs" />
        <Select value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }} className="w-40" aria-label="Status">
          <option value="">All statuses</option>
          <option value="draft">Draft</option>
          <option value="published">Published</option>
          <option value="archived">Archived</option>
        </Select>
      </Toolbar>
      {isError ? <ErrorState error={error} retry={refetch} /> : isLoading ? <LoadingRows /> : !data?.items.length ? <EmptyState title="No mission updates" /> : (
        <>
          <Table head={['Update', 'Mission', 'Type', 'Event date', 'Status', 'Author', '']}>
            {data.items.map((u) => (
              <tr key={u.id} className="hover:bg-elevated/30">
                <Td><Link href={`/missions/${u.mission.id}?tab=updates`} className="font-medium text-fg hover:text-accent">{u.title}</Link></Td>
                <Td className="text-muted">{u.mission.title}</Td>
                <Td className="text-muted">{label(u.updateType)}</Td>
                <Td className="text-muted">{fmtDate(u.eventDate)}</Td>
                <Td><StatusBadge status={u.status} publishedAt={u.publishedAt} /></Td>
                <Td className="text-muted">{u.author?.displayName ?? '—'}</Td>
                <Td className="text-right">{<PurgeButton compact label="Delete" entity="mission-update" id={u.id} />}</Td>
              </tr>
            ))}
          </Table>
          <Pager page={data.meta.page} totalPages={data.meta.totalPages} total={data.meta.total} onPage={setPage} />
        </>
      )}
    </>
  );
}

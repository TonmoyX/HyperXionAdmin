'use client';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { api, qs } from '@/lib/api';
import { useDebounced } from '@/lib/hooks';
import { fmtDate, label } from '@/lib/format';
import type { ContentStatus } from '@/lib/types';
import { Badge, EmptyState, ErrorState, Input, LinkButton, LoadingRows, PageHeader, Pager, Select, StatusBadge, Table, Td, Toolbar } from '@/components/ui';
import { PurgeButton } from '@/components/PurgeButton';

interface Row {
  id: string;
  name: string;
  slug: string;
  spacecraftType: string;
  missionStatus: string;
  operator: string | null;
  status: ContentStatus;
  publishedAt: string | null;
  isFeatured: boolean;
  launchDate: string | null;
  updatedAt: string;
  mission: { id: string; title: string } | null;
}

const SPACECRAFT_TYPES = ['probe', 'orbiter', 'lander', 'rover', 'space_telescope', 'space_station', 'crewed_capsule', 'other'];
const ST_TONE: Record<string, 'success' | 'indigo' | 'info' | 'neutral' | 'danger'> = { active: 'success', planned: 'indigo', completed: 'info', retired: 'neutral', lost: 'danger' };

export default function SpacecraftListPage() {
  const [q, setQ] = useState('');
  const [status, setStatus] = useState('');
  const [type, setType] = useState('');
  const [page, setPage] = useState(1);
  const dq = useDebounced(q);
  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['spacecraft', { dq, status, type, page }],
    queryFn: () => api.list<Row>(`/admin/spacecraft${qs({ q: dq, status, spacecraftType: type, page, limit: 25 })}`),
  });
  return (
    <>
      <PageHeader title="Spacecraft" description="Probes, orbiters, rovers, telescopes and stations shown on the public Spacecraft page." actions={<LinkButton href="/spacecraft/new" variant="primary">+ Add spacecraft</LinkButton>} />
      <Toolbar>
        <Input placeholder="Search name or operator…" value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} className="max-w-xs" />
        <Select value={type} onChange={(e) => { setType(e.target.value); setPage(1); }} className="w-48" aria-label="Type">
          <option value="">All types</option>
          {SPACECRAFT_TYPES.map((t) => <option key={t} value={t}>{label(t)}</option>)}
        </Select>
        <Select value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }} className="w-40" aria-label="Publishing">
          <option value="">Any publishing</option>
          <option value="draft">Draft</option>
          <option value="published">Published</option>
          <option value="archived">Archived</option>
        </Select>
      </Toolbar>
      {isError ? <ErrorState error={error} retry={refetch} /> : isLoading ? <LoadingRows /> : !data?.items.length ? <EmptyState title="No spacecraft yet" /> : (
        <>
          <Table head={['Spacecraft', 'Type', 'Mission status', 'Launch', 'Linked mission', 'Publishing', 'Updated', '']}>
            {data.items.map((c) => (
              <tr key={c.id} className="hover:bg-elevated/30">
                <Td>
                  <Link href={`/spacecraft/${c.id}`} className="font-medium text-fg hover:text-accent">{c.name}</Link>
                  {c.isFeatured && <span className="ml-2"><Badge tone="info">Featured</Badge></span>}
                  <div className="text-xs text-muted">{c.operator}</div>
                </Td>
                <Td className="text-muted">{label(c.spacecraftType)}</Td>
                <Td><Badge tone={ST_TONE[c.missionStatus]}>{label(c.missionStatus)}</Badge></Td>
                <Td className="text-muted">{fmtDate(c.launchDate)}</Td>
                <Td className="text-muted">{c.mission?.title ?? '—'}</Td>
                <Td><StatusBadge status={c.status} publishedAt={c.publishedAt} /></Td>
                <Td className="text-muted">{fmtDate(c.updatedAt)}</Td>
                <Td className="text-right">{<PurgeButton compact label="Delete" entity="spacecraft" id={c.id} />}</Td>
              </tr>
            ))}
          </Table>
          <Pager page={data.meta.page} totalPages={data.meta.totalPages} total={data.meta.total} onPage={setPage} />
        </>
      )}
    </>
  );
}

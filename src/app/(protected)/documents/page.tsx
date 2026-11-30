'use client';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { api, qs } from '@/lib/api';
import { useDebounced } from '@/lib/hooks';
import { fmtBytes, fmtDate, label } from '@/lib/format';
import type { ContentStatus } from '@/lib/types';
import { Badge, EmptyState, ErrorState, Input, LinkButton, LoadingRows, PageHeader, Pager, Select, StatusBadge, Table, Td, Toolbar } from '@/components/ui';
import { PurgeButton } from '@/components/PurgeButton';

interface Row {
  id: string;
  title: string;
  slug: string;
  topic: string | null;
  level: string;
  status: ContentStatus;
  publishedAt: string | null;
  isFeatured: boolean;
  downloadCount: number;
  updatedAt: string;
  file: { byteSize: number; originalFilename: string };
}

export default function DocumentsPage() {
  const [q, setQ] = useState('');
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const dq = useDebounced(q);
  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['documents', { dq, status, page }],
    queryFn: () => api.list<Row>(`/admin/documents${qs({ collection: 'rocket-science', q: dq, status, page, limit: 25 })}`),
  });
  return (
    <>
      <PageHeader title="Rocket Science library" description="Open-access PDF guides shown at /rocket-science. Anyone can read and download them — no account needed." actions={<LinkButton href="/documents/new" variant="primary">+ Add PDF</LinkButton>} />
      <Toolbar>
        <Input placeholder="Search title, topic, author…" value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} className="max-w-xs" />
        <Select value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }} className="w-40" aria-label="Status">
          <option value="">All statuses</option>
          <option value="draft">Draft</option>
          <option value="published">Published</option>
          <option value="archived">Archived</option>
        </Select>
      </Toolbar>
      {isError ? <ErrorState error={error} retry={refetch} /> : isLoading ? <LoadingRows /> : !data?.items.length ? <EmptyState title="No PDFs yet" message="Upload a PDF, add a summary and publish it." /> : (
        <>
          <Table head={['Document', 'Topic', 'Level', 'File', 'Downloads', 'Status', 'Updated', '']}>
            {data.items.map((d) => (
              <tr key={d.id} className="hover:bg-elevated/30">
                <Td>
                  <Link href={`/documents/${d.id}`} className="font-medium text-fg hover:text-accent">{d.title}</Link>
                  {d.isFeatured && <span className="ml-2"><Badge tone="info">Featured</Badge></span>}
                </Td>
                <Td className="text-muted">{d.topic ?? '—'}</Td>
                <Td className="text-muted">{label(d.level)}</Td>
                <Td className="text-xs text-muted">{fmtBytes(d.file.byteSize)}</Td>
                <Td className="tabular-nums">{d.downloadCount}</Td>
                <Td><StatusBadge status={d.status} publishedAt={d.publishedAt} /></Td>
                <Td className="text-muted">{fmtDate(d.updatedAt)}</Td>
                <Td className="text-right">{<PurgeButton compact label="Delete" entity="document" id={d.id} />}</Td>
              </tr>
            ))}
          </Table>
          <Pager page={data.meta.page} totalPages={data.meta.totalPages} total={data.meta.total} onPage={setPage} />
        </>
      )}
    </>
  );
}

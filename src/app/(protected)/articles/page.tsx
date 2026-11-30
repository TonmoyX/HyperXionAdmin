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
  title: string;
  slug: string;
  kind: string;
  status: ContentStatus;
  publishedAt: string | null;
  isFeatured: boolean;
  tags: string[];
  updatedAt: string;
  author: { displayName: string } | null;
}

export default function ArticlesPage() {
  const [q, setQ] = useState('');
  const [status, setStatus] = useState('');
  const [kind, setKind] = useState('');
  const [page, setPage] = useState(1);
  const dq = useDebounced(q);
  const { data, isLoading, isError, error, refetch } = useQuery({ queryKey: ['articles', { dq, status, kind, page }], queryFn: () => api.list<Row>(`/admin/articles${qs({ q: dq, status, kind, page, limit: 25 })}`) });
  return (
    <>
      <PageHeader title="Articles & discoveries" description="Educational content, discoveries and learning resources." actions={<LinkButton href="/articles/new" variant="primary">+ New article</LinkButton>} />
      <Toolbar>
        <Input placeholder="Search articles…" value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} className="max-w-xs" />
        <Select value={kind} onChange={(e) => { setKind(e.target.value); setPage(1); }} className="w-40" aria-label="Kind">
          <option value="">All kinds</option>
          <option value="article">Article</option>
          <option value="discovery">Discovery</option>
          <option value="educational">Educational</option>
        </Select>
        <Select value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }} className="w-40" aria-label="Status">
          <option value="">All statuses</option>
          <option value="draft">Draft</option>
          <option value="published">Published</option>
          <option value="archived">Archived</option>
        </Select>
      </Toolbar>
      {isError ? <ErrorState error={error} retry={refetch} /> : isLoading ? <LoadingRows /> : !data?.items.length ? <EmptyState title="No articles" /> : (
        <>
          <Table head={['Title', 'Kind', 'Tags', 'Author', 'Status', 'Updated', '']}>
            {data.items.map((a) => (
              <tr key={a.id} className="hover:bg-elevated/30">
                <Td><Link href={`/articles/${a.id}`} className="font-medium text-fg hover:text-accent">{a.title}</Link>{a.isFeatured && <span className="ml-2"><Badge tone="info">Featured</Badge></span>}</Td>
                <Td className="text-muted">{label(a.kind)}</Td>
                <Td className="text-xs text-muted">{a.tags.slice(0, 3).join(', ')}</Td>
                <Td className="text-muted">{a.author?.displayName ?? '—'}</Td>
                <Td><StatusBadge status={a.status} publishedAt={a.publishedAt} /></Td>
                <Td className="text-muted">{fmtDate(a.updatedAt)}</Td>
                <Td className="text-right">{<PurgeButton compact label="Delete" entity="article" id={a.id} />}</Td>
              </tr>
            ))}
          </Table>
          <Pager page={data.meta.page} totalPages={data.meta.totalPages} total={data.meta.total} onPage={setPage} />
        </>
      )}
    </>
  );
}

'use client';
/* eslint-disable @next/next/no-img-element */
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { Suspense, useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { api, qs } from '@/lib/api';
import { useDebounced } from '@/lib/hooks';
import { fmtDate, label } from '@/lib/format';
import { useCan } from '@/lib/session';
import { Badge, EmptyState, ErrorState, Input, LinkButton, LoadingRows, PageHeader, Pager, Select, StatusBadge, Table, Td, Toolbar } from '@/components/ui';
import { PurgeButton } from '@/components/PurgeButton';
import type { ContentStatus } from '@/lib/types';

interface Row {
  id: string;
  name: string;
  slug: string;
  bodyType: string;
  status: ContentStatus;
  publishedAt: string | null;
  isFeatured: boolean;
  sortOrder: number;
  updatedAt: string;
  parent: { name: string } | null;
  isSolarSystem: boolean;
  thumbnail: { thumbnailUrl?: string; variants?: Record<string, { url: string }> } | null;
}

function BodiesList() {
  const router = useRouter();
  const params = useSearchParams();
  const [q, setQ] = useState('');
  const [status, setStatus] = useState('');
  const [bodyType, setBodyType] = useState(params.get('bodyType') ?? '');
  useEffect(() => {
    setBodyType(params.get('bodyType') ?? '');
    setPage(1);
  }, [params]);
  const [page, setPage] = useState(1);
  const dq = useDebounced(q);
  const canCreate = useCan('planets.create');
  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['bodies', { dq, status, bodyType, page }],
    queryFn: () => api.list<Row>(`/admin/celestial-bodies${qs({ q: dq, status, bodyType, page, limit: 25 })}`),
  });
  return (
    <>
      <PageHeader
        title="Celestial bodies"
        description="Planets, moons, stars, black holes and comets with their scientific data and media."
        actions={canCreate && <LinkButton href="/celestial-bodies/new" variant="primary">+ Add celestial body</LinkButton>}
      />
      <Toolbar>
        <Input placeholder="Search name or slug…" value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} className="max-w-xs" />
        <Select value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }} className="w-40" aria-label="Status">
          <option value="">All statuses</option>
          <option value="draft">Draft</option>
          <option value="published">Published</option>
          <option value="archived">Archived</option>
        </Select>
        <Select value={bodyType} onChange={(e) => router.replace(e.target.value ? `/celestial-bodies?bodyType=${e.target.value}` : '/celestial-bodies')} className="w-44" aria-label="Type">
          <option value="">All types</option>
          {['star', 'planet', 'dwarf_planet', 'moon', 'black_hole', 'comet', 'galaxy', 'other'].map((t) => (
            <option key={t} value={t}>{label(t)}</option>
          ))}
        </Select>
      </Toolbar>
      {isError ? (
        <ErrorState error={error} retry={refetch} />
      ) : isLoading ? (
        <LoadingRows />
      ) : !data?.items.length ? (
        <EmptyState title="No celestial bodies found" message="Adjust filters or add a new body." />
      ) : (
        <>
          <Table head={['Name', 'Type', 'Parent', 'Status', 'Order', 'Updated', '']}>
            {data.items.map((b) => (
              <tr key={b.id} className="hover:bg-elevated/30">
                <Td>
                  <Link href={`/celestial-bodies/${b.id}`} className="flex items-center gap-3 font-medium text-fg hover:text-accent">
                    <span className="h-8 w-8 shrink-0 overflow-hidden rounded-full bg-elevated">
                      {b.thumbnail?.variants?.thumb && <img src={b.thumbnail.variants.thumb.url} alt="" className="h-full w-full object-cover" />}
                    </span>
                    {b.name}
                    {b.isFeatured && <Badge tone="info">Featured</Badge>}
                  </Link>
                  <span className="ml-11 text-xs text-muted">/{b.slug}</span>
                </Td>
                <Td>{label(b.bodyType)}{b.bodyType === 'star' && !b.isSolarSystem && <span className="ml-1 text-xs text-muted">(deep sky)</span>}</Td>
                <Td className="text-muted">{b.parent?.name ?? '—'}</Td>
                <Td><StatusBadge status={b.status} publishedAt={b.publishedAt} /></Td>
                <Td className="tabular-nums text-muted">{b.sortOrder}</Td>
                <Td className="text-muted">{fmtDate(b.updatedAt)}</Td>
                <Td className="text-right">{<PurgeButton compact label="Delete" entity="celestial-body" id={b.id} />}</Td>
              </tr>
            ))}
          </Table>
          <Pager page={data.meta.page} totalPages={data.meta.totalPages} total={data.meta.total} onPage={setPage} />
        </>
      )}
    </>
  );
}

export default function BodiesPage() {
  return (
    <Suspense fallback={<LoadingRows />}>
      <BodiesList />
    </Suspense>
  );
}

'use client';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { api, qs } from '@/lib/api';
import { useAction } from '@/lib/mutations';
import { fmtDate, label } from '@/lib/format';
import type { ContentStatus } from '@/lib/types';
import { Button, Card, EmptyState, Field, Input, LoadingRows, PageHeader, Select, StatusBadge, Table, Td, Toolbar } from '@/components/ui';
import { PurgeButton } from '@/components/PurgeButton';

interface Row {
  id: string;
  slug: string;
  title: string;
  pageType: string;
  status: ContentStatus;
  publishedAt: string | null;
  updatedAt: string;
  _count: { sections: number };
}

export default function PagesManager() {
  const router = useRouter();
  const [q, setQ] = useState('');
  const [creating, setCreating] = useState(false);
  const [draft, setDraft] = useState({ title: '', slug: '', pageType: 'standard' });
  const { data, isLoading } = useQuery({ queryKey: ['pages', q], queryFn: () => api.list<Row>(`/admin/pages${qs({ q, limit: 100 })}`) });
  const create = useAction(() => api.post<{ id: string }>('/admin/pages', { title: draft.title, ...(draft.slug && { slug: draft.slug }), pageType: draft.pageType, sections: [{ sectionKey: 'rich_text', contentJson: { title: draft.title, bodyMd: 'Write your content here.' } }] }), {
    success: 'Page created.',
    invalidate: [['pages']],
    onSuccess: (p) => router.push(`/website/pages/${p.id}`),
  });
  return (
    <>
      <PageHeader title="Pages manager" description="CMS pages built from structured sections. Additional pages are served at /p/:slug." actions={<Button variant="primary" onClick={() => setCreating(true)}>+ New page</Button>} />
      {creating && (
        <Card title="New page" className="mb-6">
          <div className="grid gap-4 sm:grid-cols-[2fr_1fr_1fr_auto] sm:items-end">
            <Field label="Title" required><Input value={draft.title} onChange={(e) => setDraft({ ...draft, title: e.target.value })} autoFocus /></Field>
            <Field label="Slug"><Input value={draft.slug} placeholder="auto" onChange={(e) => setDraft({ ...draft, slug: e.target.value })} /></Field>
            <Field label="Type">
              <Select value={draft.pageType} onChange={(e) => setDraft({ ...draft, pageType: e.target.value })}>
                <option value="standard">Standard</option>
                <option value="landing">Landing</option>
                <option value="legal">Legal</option>
              </Select>
            </Field>
            <div className="flex gap-2">
              <Button variant="primary" disabled={!draft.title.trim()} loading={create.isPending} onClick={() => create.mutate(undefined)}>Create</Button>
              <Button variant="ghost" onClick={() => setCreating(false)}>Cancel</Button>
            </div>
          </div>
        </Card>
      )}
      <Toolbar><Input placeholder="Search pages…" value={q} onChange={(e) => setQ(e.target.value)} className="max-w-xs" /></Toolbar>
      {isLoading ? <LoadingRows /> : !data?.items.length ? <EmptyState title="No pages" /> : (
        <Table head={['Page', 'Slug', 'Type', 'Sections', 'Status', 'Updated', '']}>
          {data.items.map((p) => (
            <tr key={p.id} className="hover:bg-elevated/30">
              <Td><Link href={p.pageType === 'home' ? '/website/homepage' : `/website/pages/${p.id}`} className="font-medium text-fg hover:text-accent">{p.title}</Link></Td>
              <Td className="font-mono text-xs text-muted">{p.slug}</Td>
              <Td className="text-muted">{label(p.pageType)}</Td>
              <Td className="tabular-nums">{p._count.sections}</Td>
              <Td><StatusBadge status={p.status} publishedAt={p.publishedAt} /></Td>
              <Td className="text-muted">{fmtDate(p.updatedAt)}</Td>
              <Td className="text-right">{p.pageType !== 'home' && <PurgeButton compact label="Delete" entity="page" id={p.id} />}</Td>
            </tr>
          ))}
        </Table>
      )}
    </>
  );
}

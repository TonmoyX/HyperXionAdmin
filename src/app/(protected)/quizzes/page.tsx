'use client';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { api, qs } from '@/lib/api';
import { useDebounced } from '@/lib/hooks';
import { fmtDate, label } from '@/lib/format';
import type { ContentStatus } from '@/lib/types';
import { EmptyState, ErrorState, Input, LinkButton, LoadingRows, PageHeader, Pager, Select, StatusBadge, Table, Td, Toolbar } from '@/components/ui';
import { PurgeButton } from '@/components/PurgeButton';

interface Row {
  id: string;
  title: string;
  slug: string;
  difficulty: string;
  status: ContentStatus;
  publishedAt: string | null;
  updatedAt: string;
  category: { name: string } | null;
  _count: { questions: number; attempts: number };
}

export default function QuizzesPage() {
  const [q, setQ] = useState('');
  const [status, setStatus] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [page, setPage] = useState(1);
  const dq = useDebounced(q);
  const cats = useQuery({ queryKey: ['quiz-categories'], queryFn: () => api.get<{ id: string; name: string }[]>('/admin/quiz-categories') });
  const { data, isLoading, isError, error, refetch } = useQuery({ queryKey: ['quizzes', { dq, status, categoryId, page }], queryFn: () => api.list<Row>(`/admin/quizzes${qs({ q: dq, status, categoryId, page, limit: 25 })}`) });
  return (
    <>
      <PageHeader title="Quiz builder" description="Create quizzes, questions and answer keys. Answer keys never leave the backend before submission." actions={<><LinkButton href="/quizzes/categories">Categories</LinkButton><LinkButton href="/quizzes/new" variant="primary">+ New quiz</LinkButton></>} />
      <Toolbar>
        <Input placeholder="Search quizzes…" value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} className="max-w-xs" />
        <Select value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }} className="w-40" aria-label="Status">
          <option value="">All statuses</option>
          <option value="draft">Draft</option>
          <option value="published">Published</option>
          <option value="archived">Archived</option>
        </Select>
        <Select value={categoryId} onChange={(e) => { setCategoryId(e.target.value); setPage(1); }} className="w-56" aria-label="Category">
          <option value="">All categories</option>
          {cats.data?.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </Select>
      </Toolbar>
      {isError ? <ErrorState error={error} retry={refetch} /> : isLoading ? <LoadingRows /> : !data?.items.length ? <EmptyState title="No quizzes yet" /> : (
        <>
          <Table head={['Quiz', 'Category', 'Difficulty', 'Questions', 'Attempts', 'Status', 'Updated', '']}>
            {data.items.map((x) => (
              <tr key={x.id} className="hover:bg-elevated/30">
                <Td><Link href={`/quizzes/${x.id}`} className="font-medium text-fg hover:text-accent">{x.title}</Link></Td>
                <Td className="text-muted">{x.category?.name ?? '—'}</Td>
                <Td className="text-muted">{label(x.difficulty)}</Td>
                <Td className="tabular-nums">{x._count.questions}</Td>
                <Td className="tabular-nums">{x._count.attempts}</Td>
                <Td><StatusBadge status={x.status} publishedAt={x.publishedAt} /></Td>
                <Td className="text-muted">{fmtDate(x.updatedAt)}</Td>
                <Td className="text-right">{<PurgeButton compact label="Delete" entity="quiz" id={x.id} />}</Td>
              </tr>
            ))}
          </Table>
          <Pager page={data.meta.page} totalPages={data.meta.totalPages} total={data.meta.total} onPage={setPage} />
        </>
      )}
    </>
  );
}

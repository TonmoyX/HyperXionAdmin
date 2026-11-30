'use client';
import { useRouter } from 'next/navigation';
import { useMemo } from 'react';
import { api } from '@/lib/api';
import { useAction } from '@/lib/mutations';
import { Button, PageHeader } from '@/components/ui';
import { ArticleForm, toArticlePayload, toArticleValues } from '../ArticleForm';

export default function NewArticlePage() {
  const router = useRouter();
  const initial = useMemo(() => toArticleValues(null), []);
  const create = useAction((v: Record<string, unknown>) => api.post<{ id: string }>('/admin/articles', v), { success: 'Article draft created.', invalidate: [['articles']], onSuccess: (a) => router.replace(`/articles/${a.id}`) });
  return (
    <>
      <PageHeader title="New article" back={{ href: '/articles', label: 'Articles' }} actions={<Button form="article-form" type="submit" variant="primary" loading={create.isPending}>Create draft</Button>} />
      <ArticleForm formId="article-form" initial={initial} onSubmit={(v) => create.mutate(toArticlePayload(v, true))} />
    </>
  );
}

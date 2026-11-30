'use client';
import { useQuery } from '@tanstack/react-query';
import { use, useMemo, useState } from 'react';
import { api, SITE_URL } from '@/lib/api';
import { useAction } from '@/lib/mutations';
import type { ContentStatus } from '@/lib/types';
import { ErrorState, LoadingRows, PageHeader } from '@/components/ui';
import { PublishBar } from '@/components/PublishBar';
import { ArticleForm, toArticlePayload, toArticleValues, type ArticleValues } from '../ArticleForm';

interface Article {
  id: string;
  title: string;
  slug: string;
  status: ContentStatus;
  publishedAt: string | null;
  coverMedia: { thumbnailUrl: string | null; url: string } | null;
  [k: string]: unknown;
}

export default function EditArticlePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const key = ['articles', id];
  const { data, isLoading, isError, error, refetch } = useQuery({ queryKey: key, queryFn: () => api.get<Article>(`/admin/articles/${id}`) });
  const [dirty, setDirty] = useState(false);
  const initial = useMemo(() => toArticleValues(data ?? null), [data]);
  const inv = [key, ['articles'], ['dashboard']];
  const save = useAction((v: ArticleValues) => api.patch(`/admin/articles/${id}`, toArticlePayload(v, false)), { success: 'Article saved.', invalidate: inv });
  const publish = useAction((at?: string) => api.post(`/admin/articles/${id}/publish`, at ? { publishAt: at } : {}), { success: 'Article published.', invalidate: inv });
  const unpublish = useAction(() => api.post(`/admin/articles/${id}/unpublish`), { success: 'Article unpublished.', invalidate: inv });
  const archive = useAction(() => api.post(`/admin/articles/${id}/archive`), { success: 'Article archived.', invalidate: inv });
  if (isError) return <ErrorState error={error} retry={refetch} />;
  if (isLoading || !data) return <LoadingRows rows={8} />;
  return (
    <>
      <PageHeader title={data.title} description={`/articles/${data.slug}`} back={{ href: '/articles', label: 'Articles' }} />
      <PublishBar
        status={data.status}
        publishedAt={data.publishedAt}
        dirty={dirty}
        saving={save.isPending}
        busy={publish.isPending || unpublish.isPending || archive.isPending}
        onSave={() => (document.getElementById('article-form') as HTMLFormElement | null)?.requestSubmit()}
        onPublish={(at) => publish.mutate(at)}
        onUnpublish={() => unpublish.mutate(undefined)}
        onArchive={() => archive.mutate(undefined)}
        purge={{ entity: 'article', id, redirectTo: '/articles' }}
        previewHref={`${SITE_URL}/articles/${data.slug}`}
      />
      <ArticleForm formId="article-form" initial={initial} coverUrl={data.coverMedia?.thumbnailUrl ?? data.coverMedia?.url ?? null} onDirtyChange={setDirty} onSubmit={(v) => save.mutate(v)} />
    </>
  );
}

'use client';
import { useQuery } from '@tanstack/react-query';
import { use, useMemo, useState } from 'react';
import { api, SITE_URL } from '@/lib/api';
import { useAction } from '@/lib/mutations';
import type { ContentStatus, MediaAsset } from '@/lib/types';
import { ErrorState, LoadingRows, PageHeader } from '@/components/ui';
import { PublishBar } from '@/components/PublishBar';
import { DocumentForm, toDocPayload, toDocValues, type DocValues } from '../DocumentForm';

interface Doc {
  id: string;
  title: string;
  slug: string;
  status: ContentStatus;
  publishedAt: string | null;
  downloadCount: number;
  file: MediaAsset;
  coverMedia: MediaAsset | null;
  [k: string]: unknown;
}

export default function EditDocumentPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const key = ['documents', id];
  const { data, isLoading, isError, error, refetch } = useQuery({ queryKey: key, queryFn: () => api.get<Doc>(`/admin/documents/${id}`) });
  const [dirty, setDirty] = useState(false);
  const initial = useMemo(() => toDocValues(data ?? null), [data]);
  const inv = [key, ['documents'], ['dashboard']];
  const save = useAction((v: DocValues) => api.patch(`/admin/documents/${id}`, toDocPayload(v, false)), { success: 'Document saved.', invalidate: inv });
  const publish = useAction((at?: string) => api.post(`/admin/documents/${id}/publish`, at ? { publishAt: at } : {}), { success: 'Published — now open to everyone.', invalidate: inv });
  const unpublish = useAction(() => api.post(`/admin/documents/${id}/unpublish`), { success: 'Unpublished.', invalidate: inv });
  const archive = useAction(() => api.post(`/admin/documents/${id}/archive`), { success: 'Archived.', invalidate: inv });
  if (isError) return <ErrorState error={error} retry={refetch} />;
  if (isLoading || !data) return <LoadingRows rows={8} />;
  return (
    <>
      <PageHeader title={data.title} description={`/rocket-science/${data.slug} · ${data.downloadCount} download${data.downloadCount === 1 ? '' : 's'}`} back={{ href: '/documents', label: 'Rocket Science library' }} />
      <PublishBar
        status={data.status}
        publishedAt={data.publishedAt}
        dirty={dirty}
        saving={save.isPending}
        busy={publish.isPending || unpublish.isPending || archive.isPending}
        onSave={() => (document.getElementById('doc-form') as HTMLFormElement | null)?.requestSubmit()}
        onPublish={(at) => publish.mutate(at)}
        onUnpublish={() => unpublish.mutate(undefined)}
        onArchive={() => archive.mutate(undefined)}
        purge={{ entity: 'document', id, redirectTo: '/documents' }}
        previewHref={`${SITE_URL}/rocket-science/${data.slug}`}
      />
      <DocumentForm formId="doc-form" initial={initial} file={data.file} cover={data.coverMedia} onDirtyChange={setDirty} onSubmit={(v) => save.mutate(v)} />
    </>
  );
}

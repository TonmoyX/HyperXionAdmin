'use client';
import { useQuery } from '@tanstack/react-query';
import { use, useMemo, useRef, useState } from 'react';
import { api, SITE_URL } from '@/lib/api';
import { useAction } from '@/lib/mutations';
import { useCan } from '@/lib/session';
import type { ContentStatus, MediaLink } from '@/lib/types';
import { ErrorState, LoadingRows, PageHeader } from '@/components/ui';
import { PublishBar } from '@/components/PublishBar';
import { MediaSlots } from '@/components/MediaSlots';
import { BodyForm, toFormValues, toPayload, type BodyFormValues } from '../BodyForm';

interface Body {
  id: string;
  name: string;
  slug: string;
  status: ContentStatus;
  publishedAt: string | null;
  media: MediaLink[];
  [k: string]: unknown;
}

export default function EditBodyPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const key = ['bodies', id];
  const { data, isLoading, isError, error, refetch } = useQuery({ queryKey: key, queryFn: () => api.get<Body>(`/admin/celestial-bodies/${id}`) });
  const [dirty, setDirty] = useState(false);
  const formRef = useRef<HTMLFormElement | null>(null);
  const initial = useMemo(() => toFormValues(data ?? null), [data]);
  const canPublish = useCan('planets.publish');
  const inv = [key, ['bodies'], ['dashboard']];

  const save = useAction((v: BodyFormValues) => api.patch(`/admin/celestial-bodies/${id}`, toPayload(v, false)), { success: 'Changes saved.', invalidate: inv });
  const publish = useAction((at?: string) => api.post(`/admin/celestial-bodies/${id}/publish`, at ? { publishAt: at } : {}), { success: (d) => ((d as Body).publishedAt && new Date((d as Body).publishedAt!) > new Date() ? 'Publication scheduled.' : 'Published — the public page is updating.'), invalidate: inv });
  const unpublish = useAction(() => api.post(`/admin/celestial-bodies/${id}/unpublish`), { success: 'Unpublished.', invalidate: inv });
  const archive = useAction(() => api.post(`/admin/celestial-bodies/${id}/archive`), { success: 'Archived.', invalidate: inv });
  const attach = useAction(({ role, mediaAssetId }: { role: string; mediaAssetId: string }) => api.post(`/admin/celestial-bodies/${id}/media`, { role, mediaAssetId }), { success: 'Image attached.', invalidate: [key] });
  const detach = useAction((linkId: string) => api.del(`/admin/celestial-bodies/${id}/media/${linkId}`), { success: 'Image removed.', invalidate: [key] });

  if (isError) return <ErrorState error={error} retry={refetch} />;
  if (isLoading || !data) return <LoadingRows rows={8} />;
  const busy = publish.isPending || unpublish.isPending || archive.isPending;

  return (
    <>
      <PageHeader title={data.name} description={`/celestial-bodies/${data.slug}`} back={{ href: '/celestial-bodies', label: 'Celestial bodies' }} />
      <PublishBar
        status={data.status}
        publishedAt={data.publishedAt}
        dirty={dirty}
        saving={save.isPending}
        busy={busy}
        canPublish={canPublish}
        onSave={() => (formRef.current ?? (document.getElementById('body-form') as HTMLFormElement))?.requestSubmit()}
        onPublish={canPublish ? (at) => publish.mutate(at) : undefined}
        onUnpublish={canPublish ? () => unpublish.mutate(undefined) : undefined}
        onArchive={canPublish ? () => archive.mutate(undefined) : undefined}
        purge={{ entity: 'celestial-body', id, redirectTo: '/celestial-bodies' }}
        previewHref={`${SITE_URL}/celestial-bodies/${data.slug}`}
      />
      <div className="mb-6">
        <MediaSlots links={data.media} busy={attach.isPending || detach.isPending} onAttach={(role, m) => attach.mutate({ role, mediaAssetId: m.id })} onDetach={(l) => detach.mutate(l.id)} />
      </div>
      <BodyForm formId="body-form" initial={initial} excludeId={id} onDirtyChange={setDirty} onSubmit={(v) => save.mutate(v)} submitting={save.isPending} />
    </>
  );
}

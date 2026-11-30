'use client';
import { useQuery } from '@tanstack/react-query';
import { use, useMemo, useState } from 'react';
import { api, SITE_URL } from '@/lib/api';
import { useAction } from '@/lib/mutations';
import type { ContentStatus, MediaLink } from '@/lib/types';
import { ErrorState, LoadingRows, PageHeader } from '@/components/ui';
import { PublishBar } from '@/components/PublishBar';
import { MediaSlots } from '@/components/MediaSlots';
import { SpacecraftForm, toCraftPayload, toCraftValues, type CraftValues } from '../SpacecraftForm';

interface Craft {
  id: string;
  name: string;
  slug: string;
  status: ContentStatus;
  publishedAt: string | null;
  media: MediaLink[];
  [k: string]: unknown;
}

export default function EditSpacecraftPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const key = ['spacecraft', id];
  const { data, isLoading, isError, error, refetch } = useQuery({ queryKey: key, queryFn: () => api.get<Craft>(`/admin/spacecraft/${id}`) });
  const [dirty, setDirty] = useState(false);
  const initial = useMemo(() => toCraftValues(data ?? null), [data]);
  const inv = [key, ['spacecraft'], ['dashboard']];
  const save = useAction((v: CraftValues) => api.patch(`/admin/spacecraft/${id}`, toCraftPayload(v, false)), { success: 'Spacecraft saved.', invalidate: inv });
  const publish = useAction((at?: string) => api.post(`/admin/spacecraft/${id}/publish`, at ? { publishAt: at } : {}), { success: 'Spacecraft published.', invalidate: inv });
  const unpublish = useAction(() => api.post(`/admin/spacecraft/${id}/unpublish`), { success: 'Unpublished.', invalidate: inv });
  const archive = useAction(() => api.post(`/admin/spacecraft/${id}/archive`), { success: 'Archived.', invalidate: inv });
  const attach = useAction(({ role, mediaAssetId }: { role: string; mediaAssetId: string }) => api.post(`/admin/spacecraft/${id}/media`, { role, mediaAssetId }), { success: 'Image attached.', invalidate: [key] });
  const detach = useAction((linkId: string) => api.del(`/admin/spacecraft/${id}/media/${linkId}`), { success: 'Image removed.', invalidate: [key] });
  if (isError) return <ErrorState error={error} retry={refetch} />;
  if (isLoading || !data) return <LoadingRows rows={8} />;
  return (
    <>
      <PageHeader title={data.name} description={`/spacecraft/${data.slug}`} back={{ href: '/spacecraft', label: 'Spacecraft' }} />
      <PublishBar
        status={data.status}
        publishedAt={data.publishedAt}
        dirty={dirty}
        saving={save.isPending}
        busy={publish.isPending || unpublish.isPending || archive.isPending}
        onSave={() => (document.getElementById('craft-form') as HTMLFormElement | null)?.requestSubmit()}
        onPublish={(at) => publish.mutate(at)}
        onUnpublish={() => unpublish.mutate(undefined)}
        onArchive={() => archive.mutate(undefined)}
        purge={{ entity: 'spacecraft', id, redirectTo: '/spacecraft' }}
        previewHref={`${SITE_URL}/spacecraft/${data.slug}`}
      />
      <div className="mb-6">
        <MediaSlots links={data.media} busy={attach.isPending || detach.isPending} onAttach={(role, m) => attach.mutate({ role, mediaAssetId: m.id })} onDetach={(l) => detach.mutate(l.id)} />
      </div>
      <SpacecraftForm formId="craft-form" initial={initial} onDirtyChange={setDirty} onSubmit={(v) => save.mutate(v)} />
    </>
  );
}

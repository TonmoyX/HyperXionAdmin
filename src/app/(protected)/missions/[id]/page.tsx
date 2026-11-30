'use client';
import { useQuery } from '@tanstack/react-query';
import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense, use, useMemo, useState } from 'react';
import { api, SITE_URL } from '@/lib/api';
import { useAction } from '@/lib/mutations';
import type { ContentStatus, MediaLink } from '@/lib/types';
import { ErrorState, LoadingRows, OpStatusBadge, PageHeader, Tabs } from '@/components/ui';
import { PublishBar } from '@/components/PublishBar';
import { MediaSlots } from '@/components/MediaSlots';
import { UpdatesPanel } from '@/features/missions/UpdatesPanel';
import { RoadmapPanel } from '@/features/missions/RoadmapPanel';
import { MissionForm, toMissionPayload, toMissionValues, type MissionFormValues } from '../MissionForm';

interface Mission {
  id: string;
  title: string;
  slug: string;
  missionCode: string;
  operationalStatus: string;
  publishingStatus: ContentStatus;
  publishedAt: string | null;
  media: MediaLink[];
  _count: { updates: number; roadmap: number; milestones: number };
  [k: string]: unknown;
}
type Tab = 'details' | 'updates' | 'roadmap' | 'milestones' | 'media';

function Editor({ id }: { id: string }) {
  const router = useRouter();
  const params = useSearchParams();
  const tab = (params.get('tab') as Tab) ?? 'details';
  const setTab = (t: Tab) => router.replace(`/missions/${id}${t === 'details' ? '' : `?tab=${t}`}`);
  const key = ['missions', id];
  const { data, isLoading, isError, error, refetch } = useQuery({ queryKey: key, queryFn: () => api.get<Mission>(`/admin/missions/${id}`) });
  const [dirty, setDirty] = useState(false);
  const initial = useMemo(() => toMissionValues(data ?? null), [data]);
  const inv = [key, ['missions'], ['dashboard']];
  const save = useAction((v: MissionFormValues) => api.patch(`/admin/missions/${id}`, toMissionPayload(v, false)), { success: 'Mission saved.', invalidate: inv });
  const publish = useAction((at?: string) => api.post(`/admin/missions/${id}/publish`, at ? { publishAt: at } : {}), { success: 'Mission published.', invalidate: inv });
  const unpublish = useAction(() => api.post(`/admin/missions/${id}/unpublish`), { success: 'Mission unpublished.', invalidate: inv });
  const archive = useAction(() => api.post(`/admin/missions/${id}/archive`), { success: 'Mission archived.', invalidate: inv });
  const attach = useAction(({ role, mediaAssetId }: { role: string; mediaAssetId: string }) => api.post(`/admin/missions/${id}/media`, { role, mediaAssetId }), { success: 'Image attached.', invalidate: [key] });
  const detach = useAction((linkId: string) => api.del(`/admin/missions/${id}/media/${linkId}`), { success: 'Image removed.', invalidate: [key] });

  if (isError) return <ErrorState error={error} retry={refetch} />;
  if (isLoading || !data) return <LoadingRows rows={8} />;

  return (
    <>
      <PageHeader title={data.title} description={<span className="flex items-center gap-2"><span className="font-mono">{data.missionCode}</span><OpStatusBadge status={data.operationalStatus} /></span>} back={{ href: '/missions', label: 'Missions' }} />
      <PublishBar
        status={data.publishingStatus}
        publishedAt={data.publishedAt}
        dirty={dirty}
        saving={save.isPending}
        busy={publish.isPending || unpublish.isPending || archive.isPending}
        onSave={() => (document.getElementById('mission-form') as HTMLFormElement | null)?.requestSubmit()}
        onPublish={(at) => publish.mutate(at)}
        onUnpublish={() => unpublish.mutate(undefined)}
        onArchive={() => archive.mutate(undefined)}
        purge={{ entity: 'mission', id, redirectTo: '/missions' }}
        previewHref={`${SITE_URL}/missions/${data.slug}`}
      />
      <Tabs<Tab>
        value={tab}
        onChange={setTab}
        tabs={[
          { id: 'details', label: 'Details' },
          { id: 'updates', label: 'Updates', count: data._count.updates },
          { id: 'roadmap', label: 'Roadmap', count: data._count.roadmap },
          { id: 'milestones', label: 'Milestones', count: data._count.milestones },
          { id: 'media', label: 'Media', count: data.media.length },
        ]}
      />
      {tab === 'details' && <MissionForm formId="mission-form" initial={initial} currentStatus={data.operationalStatus} onDirtyChange={setDirty} onSubmit={(v) => save.mutate(v)} />}
      {tab === 'updates' && <UpdatesPanel missionId={id} />}
      {tab === 'roadmap' && <RoadmapPanel missionId={id} kind="roadmap" />}
      {tab === 'milestones' && <RoadmapPanel missionId={id} kind="milestones" />}
      {tab === 'media' && <MediaSlots links={data.media} busy={attach.isPending || detach.isPending} onAttach={(role, m) => attach.mutate({ role, mediaAssetId: m.id })} onDetach={(l) => detach.mutate(l.id)} />}
    </>
  );
}

export default function MissionEditorPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  return (
    <Suspense fallback={<LoadingRows rows={8} />}>
      <Editor id={id} />
    </Suspense>
  );
}

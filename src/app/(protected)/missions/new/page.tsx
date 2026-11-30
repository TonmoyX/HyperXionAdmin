'use client';
import { useRouter } from 'next/navigation';
import { useMemo } from 'react';
import { api } from '@/lib/api';
import { useAction } from '@/lib/mutations';
import { Button, PageHeader } from '@/components/ui';
import { MissionForm, toMissionPayload, toMissionValues } from '../MissionForm';

export default function NewMissionPage() {
  const router = useRouter();
  const initial = useMemo(() => toMissionValues(null), []);
  const create = useAction((v: Record<string, unknown>) => api.post<{ id: string }>('/admin/missions', v), {
    success: 'Mission draft created.',
    invalidate: [['missions']],
    onSuccess: (m) => router.replace(`/missions/${m.id}`),
  });
  return (
    <>
      <PageHeader title="New mission" back={{ href: '/missions', label: 'Missions' }} actions={<Button form="mission-form" type="submit" variant="primary" loading={create.isPending}>Create draft</Button>} />
      <MissionForm formId="mission-form" initial={initial} onSubmit={(v) => create.mutate(toMissionPayload(v, true))} />
    </>
  );
}

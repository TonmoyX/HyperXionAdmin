'use client';
import { useRouter } from 'next/navigation';
import { useMemo } from 'react';
import { api } from '@/lib/api';
import { useAction } from '@/lib/mutations';
import { Button, PageHeader } from '@/components/ui';
import { SpacecraftForm, toCraftPayload, toCraftValues } from '../SpacecraftForm';

export default function NewSpacecraftPage() {
  const router = useRouter();
  const initial = useMemo(() => toCraftValues(null), []);
  const create = useAction((v: Record<string, unknown>) => api.post<{ id: string }>('/admin/spacecraft', v), { success: 'Spacecraft draft created.', invalidate: [['spacecraft']], onSuccess: (c) => router.replace(`/spacecraft/${c.id}`) });
  return (
    <>
      <PageHeader title="New spacecraft" back={{ href: '/spacecraft', label: 'Spacecraft' }} actions={<Button form="craft-form" type="submit" variant="primary" loading={create.isPending}>Create draft</Button>} />
      <SpacecraftForm formId="craft-form" initial={initial} onSubmit={(v) => create.mutate(toCraftPayload(v, true))} />
    </>
  );
}

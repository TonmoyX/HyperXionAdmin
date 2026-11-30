'use client';
import { useRouter } from 'next/navigation';
import { useMemo } from 'react';
import { api } from '@/lib/api';
import { useAction } from '@/lib/mutations';
import { Button, PageHeader } from '@/components/ui';
import { BodyForm, toFormValues, toPayload } from '../BodyForm';

export default function NewBodyPage() {
  const router = useRouter();
  const initial = useMemo(() => toFormValues(null), []);
  const create = useAction((v: Record<string, unknown>) => api.post<{ id: string }>('/admin/celestial-bodies', v), {
    success: 'Draft created. Add media and publish when ready.',
    invalidate: [['bodies']],
    onSuccess: (b) => router.replace(`/celestial-bodies/${b.id}`),
  });
  return (
    <>
      <PageHeader
        title="New celestial body"
        back={{ href: '/celestial-bodies', label: 'Celestial bodies' }}
        actions={
          <Button form="body-form" type="submit" variant="primary" loading={create.isPending}>
            Create draft
          </Button>
        }
      />
      <BodyForm formId="body-form" initial={initial} onSubmit={(v) => create.mutate(toPayload(v, true))} submitting={create.isPending} />
    </>
  );
}

'use client';
import { useRouter } from 'next/navigation';
import { useMemo } from 'react';
import { api } from '@/lib/api';
import { useAction } from '@/lib/mutations';
import { Button, PageHeader } from '@/components/ui';
import { DocumentForm, toDocPayload, toDocValues } from '../DocumentForm';

export default function NewDocumentPage() {
  const router = useRouter();
  const initial = useMemo(() => toDocValues(null), []);
  const create = useAction((v: Record<string, unknown>) => api.post<{ id: string }>('/admin/documents', v), { success: 'Document draft created.', invalidate: [['documents']], onSuccess: (d) => router.replace(`/documents/${d.id}`) });
  return (
    <>
      <PageHeader title="Add PDF" back={{ href: '/documents', label: 'Rocket Science library' }} actions={<Button form="doc-form" type="submit" variant="primary" loading={create.isPending}>Create draft</Button>} />
      <DocumentForm formId="doc-form" initial={initial} onSubmit={(v) => create.mutate(toDocPayload(v, true))} />
    </>
  );
}

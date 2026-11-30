'use client';
import { useQuery } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { api } from '@/lib/api';
import { fmtDate, label, toDateInput } from '@/lib/format';
import { useAction } from '@/lib/mutations';
import type { ContentStatus } from '@/lib/types';
import { Button, Card, EmptyState, Field, Input, LoadingRows, Select, StatusBadge, Textarea } from '@/components/ui';
import { MarkdownField } from '@/components/MarkdownField';
import { PurgeButton } from '@/components/PurgeButton';
import { useConfirm } from '@/components/confirm';

interface Update {
  id: string;
  title: string;
  summary: string | null;
  contentMd: string | null;
  updateType: string;
  status: ContentStatus;
  eventDate: string | null;
  publishedAt: string | null;
}
type Values = { title: string; summary: string; contentMd: string; updateType: string; eventDate: string };

export function UpdatesPanel({ missionId }: { missionId: string }) {
  const key = ['mission-updates', missionId];
  const { data, isLoading } = useQuery({ queryKey: key, queryFn: () => api.list<Update>(`/admin/missions/${missionId}/updates?limit=100`) });
  const [editing, setEditing] = useState<Update | 'new' | null>(null);
  const confirm = useConfirm();
  const inv = [key, ['missions'], ['dashboard']];
  const setStatus = useAction(({ id, action }: { id: string; action: 'publish' | 'unpublish' | 'archive' }) => api.post(`/admin/mission-updates/${id}/${action}`, action === 'publish' ? {} : undefined), { success: 'Update status changed.', invalidate: inv });

  return (
    <div className="grid gap-6 xl:grid-cols-[1fr_28rem]">
      <Card title="Chronological updates" actions={<Button variant="primary" onClick={() => setEditing('new')}>+ New update</Button>}>
        {isLoading ? (
          <LoadingRows />
        ) : !data?.items.length ? (
          <EmptyState title="No updates yet" message="Publish progress reports and announcements for this mission." />
        ) : (
          <ol className="divide-y divide-line/50">
            {data.items.map((u) => (
              <li key={u.id} className="flex flex-wrap items-start justify-between gap-3 py-3">
                <button type="button" className="min-w-0 text-left" onClick={() => setEditing(u)}>
                  <p className="font-medium text-fg hover:text-accent">{u.title}</p>
                  <p className="text-xs text-muted">{fmtDate(u.eventDate)} · {label(u.updateType)}</p>
                </button>
                <div className="flex items-center gap-2">
                  <StatusBadge status={u.status} publishedAt={u.publishedAt} />
                  {u.status !== 'published' ? (
                    <Button variant="success" className="px-2.5 py-1 text-xs" onClick={() => setStatus.mutate({ id: u.id, action: 'publish' })}>Publish</Button>
                  ) : (
                    <Button variant="ghost" className="px-2.5 py-1 text-xs" onClick={async () => (await confirm({ title: 'Unpublish update?', danger: true, confirmLabel: 'Unpublish' })) && setStatus.mutate({ id: u.id, action: 'unpublish' })}>Unpublish</Button>
                  )}
                  {u.status !== 'archived' && (
                    <Button variant="ghost" className="px-2.5 py-1 text-xs" onClick={async () => (await confirm({ title: 'Archive update?', message: 'It will be hidden from the public timeline.', danger: true, confirmLabel: 'Archive' })) && setStatus.mutate({ id: u.id, action: 'archive' })}>Archive</Button>
                  )}
                  <PurgeButton compact label="Delete" entity="mission-update" id={u.id} />
                </div>
              </li>
            ))}
          </ol>
        )}
      </Card>
      {editing && <UpdateEditor key={editing === 'new' ? 'new' : editing.id} missionId={missionId} update={editing === 'new' ? null : editing} onDone={() => setEditing(null)} />}
    </div>
  );
}

function UpdateEditor({ missionId, update, onDone }: { missionId: string; update: Update | null; onDone: () => void }) {
  const form = useForm<Values>();
  useEffect(() => {
    form.reset({ title: update?.title ?? '', summary: update?.summary ?? '', contentMd: update?.contentMd ?? '', updateType: update?.updateType ?? 'progress', eventDate: toDateInput(update?.eventDate) || new Date().toISOString().slice(0, 10) });
  }, [update, form]);
  const inv = [['mission-updates', missionId], ['missions']];
  const save = useAction(
    (v: Values) => {
      const body = { title: v.title, summary: v.summary || (update ? null : undefined), contentMd: v.contentMd || (update ? null : undefined), updateType: v.updateType, eventDate: v.eventDate || undefined };
      return update ? api.patch(`/admin/mission-updates/${update.id}`, body) : api.post(`/admin/missions/${missionId}/updates`, body);
    },
    { success: update ? 'Update saved.' : 'Update created as draft.', invalidate: inv, onSuccess: onDone },
  );
  return (
    <Card title={update ? 'Edit update' : 'New update'} actions={<button type="button" onClick={onDone} className="text-xs text-muted hover:text-fg">Close ✕</button>}>
      <form onSubmit={form.handleSubmit((v) => save.mutate(v))} className="space-y-4">
        <Field label="Title" required error={form.formState.errors.title?.message}><Input {...form.register('title', { required: 'Title is required', maxLength: 200 })} /></Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Type">
            <Select {...form.register('updateType')}>{['progress', 'announcement', 'milestone', 'media', 'other'].map((t) => <option key={t} value={t}>{label(t)}</option>)}</Select>
          </Field>
          <Field label="Event date"><Input type="date" {...form.register('eventDate')} /></Field>
        </div>
        <Field label="Summary"><Textarea rows={2} className="font-sans" {...form.register('summary')} /></Field>
        <div>
          <span className="mb-1.5 block text-xs font-medium text-fg">Content</span>
          <MarkdownField {...form.register('contentMd')} value={form.watch('contentMd')} rows={8} />
        </div>
        <Button type="submit" variant="primary" loading={save.isPending}>{update ? 'Save update' : 'Create draft'}</Button>
      </form>
    </Card>
  );
}

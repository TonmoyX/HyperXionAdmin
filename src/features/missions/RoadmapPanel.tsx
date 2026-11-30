'use client';
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { api } from '@/lib/api';
import { fmtDate, label, toDateInput } from '@/lib/format';
import { useAction } from '@/lib/mutations';
import type { RoadmapStatus } from '@/lib/types';
import { Badge, Button, Card, Checkbox, EmptyState, Field, Input, LoadingRows, Select, Textarea } from '@/components/ui';
import { useConfirm } from '@/components/confirm';

interface Item {
  id: string;
  title: string;
  descriptionMd?: string | null;
  description?: string | null;
  status: RoadmapStatus;
  progressPercent?: number;
  plannedStartDate?: string | null;
  targetDate: string | null;
  completedAt: string | null;
  isPublic: boolean;
  sortOrder: number;
}
type Values = { title: string; description: string; status: RoadmapStatus; progressPercent: number; plannedStartDate: string; targetDate: string; isPublic: boolean; sortOrder: number };

const TONE: Record<RoadmapStatus, 'indigo' | 'info' | 'success' | 'warning'> = { planned: 'indigo', in_progress: 'info', completed: 'success', on_hold: 'warning' };

/** Shared editor for roadmap items (with progress) and milestones. */
export function RoadmapPanel({ missionId, kind }: { missionId: string; kind: 'roadmap' | 'milestones' }) {
  const isRoadmap = kind === 'roadmap';
  const key = [kind, missionId];
  const { data, isLoading } = useQuery({ queryKey: key, queryFn: () => api.get<Item[]>(`/admin/missions/${missionId}/${kind}`) });
  const [editing, setEditing] = useState<Item | 'new' | null>(null);
  const confirm = useConfirm();
  const itemPath = (id: string) => (isRoadmap ? `/admin/roadmap-items/${id}` : `/admin/milestones/${id}`);
  const remove = useAction((id: string) => api.del(itemPath(id)), { success: 'Removed.', invalidate: [key, ['missions']] });
  const noun = isRoadmap ? 'roadmap item' : 'milestone';

  return (
    <div className="grid gap-6 xl:grid-cols-[1fr_26rem]">
      <Card title={isRoadmap ? 'Roadmap items' : 'Milestones'} description="Private items are visible only here; public items appear on the mission page." actions={<Button variant="primary" onClick={() => setEditing('new')}>+ Add {noun}</Button>}>
        {isLoading ? (
          <LoadingRows />
        ) : !data?.length ? (
          <EmptyState title={`No ${noun}s yet`} />
        ) : (
          <ol className="divide-y divide-line/50">
            {data.map((it) => (
              <li key={it.id} className="flex flex-wrap items-center gap-3 py-3">
                <span className="w-6 text-right text-xs tabular-nums text-muted">{it.sortOrder}</span>
                <button type="button" className="min-w-0 flex-1 text-left" onClick={() => setEditing(it)}>
                  <p className="font-medium text-fg hover:text-accent">{it.title}</p>
                  <p className="text-xs text-muted">{it.completedAt ? `Completed ${fmtDate(it.completedAt)}` : it.targetDate ? `Target ${fmtDate(it.targetDate)}` : 'No date'}</p>
                </button>
                {isRoadmap && (
                  <div className="flex items-center gap-2">
                    <div className="h-1.5 w-16 overflow-hidden rounded-full bg-elevated"><div className="h-full bg-accent" style={{ width: `${it.progressPercent ?? 0}%` }} /></div>
                    <span className="w-9 text-xs tabular-nums text-muted">{it.progressPercent}%</span>
                  </div>
                )}
                <Badge tone={TONE[it.status]}>{label(it.status)}</Badge>
                {!it.isPublic && <Badge>Private</Badge>}
                <Button variant="ghost" className="px-2 py-1 text-xs" onClick={async () => (await confirm({ title: `Delete this ${noun}?`, message: 'This cannot be undone. The deletion is recorded in the audit log.', danger: true, confirmLabel: 'Delete' })) && remove.mutate(it.id)}>
                  Delete
                </Button>
              </li>
            ))}
          </ol>
        )}
      </Card>
      {editing && <ItemEditor key={editing === 'new' ? 'new' : editing.id} missionId={missionId} kind={kind} item={editing === 'new' ? null : editing} nextOrder={(data?.length ?? 0) * 10} onDone={() => setEditing(null)} />}
    </div>
  );
}

function ItemEditor({ missionId, kind, item, nextOrder, onDone }: { missionId: string; kind: 'roadmap' | 'milestones'; item: Item | null; nextOrder: number; onDone: () => void }) {
  const isRoadmap = kind === 'roadmap';
  const form = useForm<Values>({
    defaultValues: {
      title: item?.title ?? '',
      description: (isRoadmap ? item?.descriptionMd : item?.description) ?? '',
      status: item?.status ?? 'planned',
      progressPercent: item?.progressPercent ?? 0,
      plannedStartDate: toDateInput(item?.plannedStartDate),
      targetDate: toDateInput(item?.targetDate),
      isPublic: item?.isPublic ?? true,
      sortOrder: item?.sortOrder ?? nextOrder,
    },
  });
  const save = useAction(
    (v: Values) => {
      const base: Record<string, unknown> = { title: v.title, status: v.status, targetDate: v.targetDate || (item ? null : undefined), isPublic: v.isPublic, sortOrder: Number(v.sortOrder) };
      if (isRoadmap) Object.assign(base, { descriptionMd: v.description || (item ? null : undefined), progressPercent: Number(v.progressPercent), plannedStartDate: v.plannedStartDate || (item ? null : undefined) });
      else base.description = v.description || (item ? null : undefined);
      if (item) return api.patch(isRoadmap ? `/admin/roadmap-items/${item.id}` : `/admin/milestones/${item.id}`, base);
      return api.post(`/admin/missions/${missionId}/${kind}`, base);
    },
    { success: 'Saved.', invalidate: [[kind, missionId], ['missions']], onSuccess: onDone },
  );
  const progress = form.watch('progressPercent');
  return (
    <Card title={item ? 'Edit' : 'New'} actions={<button type="button" onClick={onDone} className="text-xs text-muted hover:text-fg">Close ✕</button>}>
      <form onSubmit={form.handleSubmit((v) => save.mutate(v))} className="space-y-4">
        <Field label="Title" required error={form.formState.errors.title?.message}><Input {...form.register('title', { required: 'Title is required', maxLength: 200 })} /></Field>
        <Field label="Description"><Textarea rows={3} className="font-sans" {...form.register('description')} /></Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Status" hint="Completed stamps the completion date.">
            <Select {...form.register('status')}>{['planned', 'in_progress', 'completed', 'on_hold'].map((s) => <option key={s} value={s}>{label(s)}</option>)}</Select>
          </Field>
          <Field label="Display order"><Input type="number" {...form.register('sortOrder', { valueAsNumber: true })} /></Field>
          {isRoadmap && <Field label="Planned start"><Input type="date" {...form.register('plannedStartDate')} /></Field>}
          <Field label="Target date"><Input type="date" {...form.register('targetDate')} /></Field>
        </div>
        {isRoadmap && (
          <Field label={`Progress — ${progress}%`}>
            <input type="range" min={0} max={100} {...form.register('progressPercent', { valueAsNumber: true })} className="w-full accent-sky-400" />
          </Field>
        )}
        <Checkbox label="Visible on public website" {...form.register('isPublic')} />
        <Button type="submit" variant="primary" loading={save.isPending}>Save</Button>
      </form>
    </Card>
  );
}

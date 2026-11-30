'use client';
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { api } from '@/lib/api';
import { useAction } from '@/lib/mutations';
import { Badge, Button, Card, Checkbox, Field, Input, LoadingRows, PageHeader, Select } from '@/components/ui';
import { useConfirm } from '@/components/confirm';

interface Item {
  id: string;
  parentId: string | null;
  label: string;
  href: string;
  location: 'header' | 'footer';
  sortOrder: number;
  isExternal: boolean;
  isEnabled: boolean;
}
type V = { label: string; href: string; location: 'header' | 'footer'; sortOrder: number; isExternal: boolean; isEnabled: boolean; parentId: string };

export default function NavigationManager() {
  const { data, isLoading } = useQuery({ queryKey: ['navigation'], queryFn: () => api.get<Item[]>('/admin/navigation') });
  const [editing, setEditing] = useState<Item | 'header' | 'footer' | null>(null);
  const confirm = useConfirm();
  const remove = useAction((id: string) => api.del(`/admin/navigation/${id}`), { success: 'Link removed.', invalidate: [['navigation']] });
  const update = useAction(({ id, body }: { id: string; body: Partial<Item> }) => api.patch(`/admin/navigation/${id}`, body), { invalidate: [['navigation']] });

  const Column = ({ location }: { location: 'header' | 'footer' }) => {
    const items = (data ?? []).filter((i) => i.location === location).sort((a, b) => a.sortOrder - b.sortOrder);
    const swap = (i: number, dir: -1 | 1) => {
      const a = items[i];
      const b = items[i + dir];
      update.mutate({ id: a.id, body: { sortOrder: b.sortOrder === a.sortOrder ? a.sortOrder + dir : b.sortOrder } });
      update.mutate({ id: b.id, body: { sortOrder: a.sortOrder } });
    };
    return (
      <Card title={location === 'header' ? 'Header menu' : 'Footer menu'} actions={<Button variant="primary" onClick={() => setEditing(location)}>+ Add link</Button>}>
        <ul className="divide-y divide-line/50">
          {items.map((it, i) => (
            <li key={it.id} className="flex items-center gap-3 py-2.5">
              <button type="button" className="min-w-0 flex-1 text-left" onClick={() => setEditing(it)}>
                <p className="font-medium text-fg hover:text-accent">{it.label} {it.parentId && <span className="text-xs text-muted">(child)</span>}</p>
                <p className="truncate font-mono text-xs text-muted">{it.href}</p>
              </button>
              {!it.isEnabled && <Badge>Hidden</Badge>}
              {it.isExternal && <Badge tone="indigo">External</Badge>}
              <Button variant="ghost" className="px-2" disabled={i === 0} onClick={() => swap(i, -1)} aria-label="Move up">↑</Button>
              <Button variant="ghost" className="px-2" disabled={i === items.length - 1} onClick={() => swap(i, 1)} aria-label="Move down">↓</Button>
              <Button variant="ghost" className="px-2 text-red-300" aria-label="Delete link" onClick={async () => (await confirm({ title: `Delete “${it.label}”?`, danger: true, confirmLabel: 'Delete' })) && remove.mutate(it.id)}>✕</Button>
            </li>
          ))}
          {!items.length && <li className="py-4 text-sm text-muted">No links.</li>}
        </ul>
      </Card>
    );
  };

  return (
    <>
      <PageHeader title="Navigation manager" description="Header and footer menus on the public website." />
      {isLoading ? <LoadingRows /> : (
        <div className="grid gap-6 xl:grid-cols-[1fr_1fr_22rem]">
          <Column location="header" />
          <Column location="footer" />
          {editing && <NavEditor key={typeof editing === 'string' ? editing : editing.id} item={typeof editing === 'string' ? null : editing} location={typeof editing === 'string' ? editing : editing.location} parents={(data ?? []).filter((i) => !i.parentId)} onDone={() => setEditing(null)} />}
        </div>
      )}
    </>
  );
}

function NavEditor({ item, location, parents, onDone }: { item: Item | null; location: 'header' | 'footer'; parents: Item[]; onDone: () => void }) {
  const form = useForm<V>({ defaultValues: { label: item?.label ?? '', href: item?.href ?? '/', location, sortOrder: item?.sortOrder ?? 99, isExternal: item?.isExternal ?? false, isEnabled: item?.isEnabled ?? true, parentId: item?.parentId ?? '' } });
  const save = useAction((v: V) => {
    const body = { ...v, sortOrder: Number(v.sortOrder), parentId: v.parentId || null };
    return item ? api.patch(`/admin/navigation/${item.id}`, body) : api.post('/admin/navigation', body);
  }, { success: 'Navigation saved.', invalidate: [['navigation']], onSuccess: onDone });
  return (
    <Card title={item ? 'Edit link' : 'New link'} actions={<button type="button" onClick={onDone} className="text-xs text-muted">Close ✕</button>}>
      <form onSubmit={form.handleSubmit((v) => save.mutate(v))} className="space-y-4">
        <Field label="Label" required><Input {...form.register('label', { required: true, maxLength: 60 })} /></Field>
        <Field label="Link" hint="/path, https://… or mailto:" error={form.formState.errors.href?.message}>
          <Input {...form.register('href', { required: true, validate: (v) => /^\/(?!\/)|^https?:\/\/|^mailto:|^#/.test(v) || 'Must start with /, https://, mailto: or #' })} />
        </Field>
        <Field label="Menu">
          <Select {...form.register('location')}><option value="header">Header</option><option value="footer">Footer</option></Select>
        </Field>
        <Field label="Parent (optional)">
          <Select {...form.register('parentId')}>
            <option value="">— Top level —</option>
            {parents.filter((p) => p.id !== item?.id).map((p) => <option key={p.id} value={p.id}>{p.label}</option>)}
          </Select>
        </Field>
        <Field label="Order"><Input type="number" {...form.register('sortOrder', { valueAsNumber: true })} /></Field>
        <Checkbox label="Opens external site" {...form.register('isExternal')} />
        <Checkbox label="Visible" {...form.register('isEnabled')} />
        <Button type="submit" variant="primary" loading={save.isPending}>Save</Button>
      </form>
    </Card>
  );
}

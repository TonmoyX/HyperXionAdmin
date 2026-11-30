'use client';
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { api } from '@/lib/api';
import { useAction } from '@/lib/mutations';
import { Badge, Button, Card, Checkbox, Field, Input, LoadingRows, PageHeader, Table, Td, Textarea } from '@/components/ui';
import { PurgeButton } from '@/components/PurgeButton';

interface Cat {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  sortOrder: number;
  isActive: boolean;
  _count: { quizzes: number };
}
type V = { name: string; slug: string; description: string; sortOrder: number; isActive: boolean };

export default function CategoriesPage() {
  const { data, isLoading } = useQuery({ queryKey: ['quiz-categories'], queryFn: () => api.get<Cat[]>('/admin/quiz-categories') });
  const [editing, setEditing] = useState<Cat | 'new' | null>(null);
  return (
    <>
      <PageHeader title="Quiz categories" back={{ href: '/quizzes', label: 'Quizzes' }} actions={<Button variant="primary" onClick={() => setEditing('new')}>+ New category</Button>} />
      <div className="grid gap-6 xl:grid-cols-[1fr_24rem]">
        {isLoading ? <LoadingRows /> : (
          <Table head={['Category', 'Slug', 'Quizzes', 'Order', 'Status', '']}>
            {data?.map((c) => (
              <tr key={c.id} className="cursor-pointer hover:bg-elevated/30" onClick={() => setEditing(c)}>
                <Td className="font-medium text-fg">{c.name}</Td>
                <Td className="text-muted">{c.slug}</Td>
                <Td className="tabular-nums">{c._count.quizzes}</Td>
                <Td className="tabular-nums text-muted">{c.sortOrder}</Td>
                <Td>{c.isActive ? <Badge tone="success">Active</Badge> : <Badge>Hidden</Badge>}</Td>
                <Td className="text-right">{<PurgeButton compact label="Delete" entity="quiz-category" id={c.id} />}</Td>
              </tr>
            ))}
          </Table>
        )}
        {editing && <CategoryEditor key={editing === 'new' ? 'new' : editing.id} cat={editing === 'new' ? null : editing} onDone={() => setEditing(null)} />}
      </div>
    </>
  );
}

function CategoryEditor({ cat, onDone }: { cat: Cat | null; onDone: () => void }) {
  const form = useForm<V>({ defaultValues: { name: cat?.name ?? '', slug: cat?.slug ?? '', description: cat?.description ?? '', sortOrder: cat?.sortOrder ?? 0, isActive: cat?.isActive ?? true } });
  const save = useAction(
    (v: V) => {
      const body = { name: v.name, ...(v.slug && { slug: v.slug }), description: v.description || undefined, sortOrder: Number(v.sortOrder), isActive: v.isActive };
      return cat ? api.patch(`/admin/quiz-categories/${cat.id}`, body) : api.post('/admin/quiz-categories', body);
    },
    { success: 'Category saved.', invalidate: [['quiz-categories']], onSuccess: onDone },
  );
  return (
    <Card title={cat ? 'Edit category' : 'New category'} actions={<button type="button" onClick={onDone} className="text-xs text-muted">Close ✕</button>}>
      <form onSubmit={form.handleSubmit((v) => save.mutate(v))} className="space-y-4">
        <Field label="Name" required><Input {...form.register('name', { required: true })} /></Field>
        <Field label="Slug" hint="Generated when empty."><Input {...form.register('slug', { pattern: /^[a-z0-9]+(-[a-z0-9]+)*$/ })} /></Field>
        <Field label="Description"><Textarea rows={3} className="font-sans" {...form.register('description')} /></Field>
        <Field label="Display order"><Input type="number" {...form.register('sortOrder', { valueAsNumber: true })} /></Field>
        <Checkbox label="Active (visible publicly)" {...form.register('isActive')} />
        <Button type="submit" variant="primary" loading={save.isPending}>Save</Button>
      </form>
    </Card>
  );
}

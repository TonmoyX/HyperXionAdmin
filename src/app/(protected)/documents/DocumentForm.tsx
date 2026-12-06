'use client';
/* eslint-disable @typescript-eslint/no-explicit-any, @next/next/no-img-element */
import { useQuery } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { api } from '@/lib/api';
import { fmtBytes } from '@/lib/format';
import { useUnsavedChanges } from '@/lib/hooks';
import type { MediaAsset } from '@/lib/types';
import { Button, Card, Checkbox, Field, Input, Select, Textarea } from '@/components/ui';
import { MarkdownField } from '@/components/MarkdownField';
import { MediaPicker } from '@/components/MediaPicker';
import { useToast } from '@/components/toast';

export interface DocValues {
  title: string;
  slug: string;
  fileMediaId: string;
  coverMediaId: string;
  summary: string;
  descriptionMd: string;
  topic: string;
  level: string;
  authors: string;
  publisher: string;
  publishedYear: string;
  license: string;
  sourceUrl: string;
  tags: string;
  seoTitle: string;
  seoDescription: string;
  isFeatured: boolean;
  sortOrder: number;
}

export const toDocValues = (d: any | null): DocValues => {
  const s = (v: unknown) => (v === null || v === undefined ? '' : String(v));
  return {
    title: s(d?.title), slug: s(d?.slug), fileMediaId: s(d?.fileMediaId), coverMediaId: s(d?.coverMediaId), summary: s(d?.summary), descriptionMd: s(d?.descriptionMd),
    topic: s(d?.topic), level: d?.level ?? 'beginner', authors: s(d?.authors), publisher: s(d?.publisher), publishedYear: s(d?.publishedYear), license: s(d?.license),
    sourceUrl: s(d?.sourceUrl), tags: (d?.tags ?? []).join(', '), seoTitle: s(d?.seoTitle), seoDescription: s(d?.seoDescription), isFeatured: !!d?.isFeatured, sortOrder: d?.sortOrder ?? 0,
  };
};

export function toDocPayload(v: DocValues, isCreate: boolean) {
  const t = (x: string) => (x.trim() === '' ? (isCreate ? undefined : null) : x.trim());
  const out: Record<string, unknown> = {
    title: v.title.trim(),
    collection: 'rocket-science',
    fileMediaId: v.fileMediaId,
    coverMediaId: v.coverMediaId || (isCreate ? undefined : null),
    summary: t(v.summary),
    descriptionMd: t(v.descriptionMd),
    topic: t(v.topic),
    level: v.level,
    authors: t(v.authors),
    publisher: t(v.publisher),
    publishedYear: v.publishedYear ? Number(v.publishedYear) : isCreate ? undefined : null,
    license: t(v.license),
    sourceUrl: t(v.sourceUrl),
    tags: v.tags.split(',').map((x) => x.trim().toLowerCase().replace(/[^a-z0-9-]+/g, '-')).filter(Boolean),
    seoTitle: t(v.seoTitle),
    seoDescription: t(v.seoDescription),
    isFeatured: v.isFeatured,
    sortOrder: Number(v.sortOrder || 0),
  };
  if (v.slug.trim()) out.slug = v.slug.trim();
  if (isCreate) for (const k of Object.keys(out)) if (out[k] === undefined) delete out[k];
  return out;
}

export function DocumentForm({ initial, file, cover, onSubmit, formId, onDirtyChange }: { initial: DocValues; file?: MediaAsset | null; cover?: MediaAsset | null; onSubmit: (v: DocValues) => void; formId: string; onDirtyChange?: (d: boolean) => void }) {
  const { register, handleSubmit, reset, watch, setValue, formState } = useForm<DocValues>({ defaultValues: initial });
  const [pdf, setPdf] = useState<MediaAsset | null>(file ?? null);
  const [img, setImg] = useState<MediaAsset | null>(cover ?? null);
  const [picker, setPicker] = useState<null | 'pdf' | 'cover'>(null);
  const toast = useToast();
  const topics = useQuery({ queryKey: ['documents', 'topics'], queryFn: () => api.get<string[]>('/admin/documents/topics?collection=rocket-science') });
  useEffect(() => {
    reset(initial);
    setPdf(file ?? null);
    setImg(cover ?? null);
  }, [initial, file, cover, reset]);
  useEffect(() => onDirtyChange?.(formState.isDirty), [formState.isDirty, onDirtyChange]);
  useUnsavedChanges(formState.isDirty);
  register('fileMediaId', { required: 'Choose or upload a PDF' });
  const err = formState.errors;
  return (
    <form id={formId} onSubmit={handleSubmit(onSubmit)} className="grid gap-6 xl:grid-cols-3" noValidate>
      <div className="space-y-6 xl:col-span-2">
        <Card title="PDF file" description="Upload a PDF (up to 100 MB). It is checked server-side and served publicly once published.">
          {pdf ? (
            <div className="flex flex-wrap items-center gap-4 rounded-xl border border-line/70 bg-bg/40 p-4">
              <span className="rounded bg-red-500/80 px-2 py-1 text-xs font-bold text-white">PDF</span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium text-fg">{pdf.originalFilename}</p>
                <p className="text-xs text-muted">{fmtBytes(pdf.byteSize)}</p>
              </div>
              <a href={pdf.url} target="_blank" rel="noopener noreferrer" className="text-sm text-accent">Preview ↗</a>
              <Button type="button" onClick={() => setPicker('pdf')}>Replace</Button>
            </div>
          ) : (
            <Button type="button" variant="primary" onClick={() => setPicker('pdf')}>Choose or upload PDF</Button>
          )}
          {err.fileMediaId && <p className="mt-2 text-xs text-red-300">{err.fileMediaId.message}</p>}
        </Card>
        <Card title="Details">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Title" required error={err.title?.message} className="sm:col-span-2"><Input {...register('title', { required: 'Title is required' })} /></Field>
            <Field label="Slug" hint="Generated from the title when empty."><Input {...register('slug', { pattern: { value: /^[a-z0-9]+(-[a-z0-9]+)*$/, message: 'Lowercase letters, digits, hyphens' } })} /></Field>
            <Field label="Topic" hint="e.g. Propulsion, Orbital Mechanics, Aerodynamics">
              <Input list="doc-topics" {...register('topic')} />
              <datalist id="doc-topics">{topics.data?.map((t) => <option key={t} value={t} />)}</datalist>
            </Field>
            <Field label="Level">
              <Select {...register('level')}>
                <option value="beginner">Beginner</option>
                <option value="intermediate">Intermediate</option>
                <option value="advanced">Advanced</option>
              </Select>
            </Field>
            <Field label="Tags" hint="Comma separated"><Input {...register('tags')} /></Field>
          </div>
          <Field label="Summary" hint="Shown on cards. Required to publish." className="mt-4"><Textarea rows={3} className="font-sans" {...register('summary', { maxLength: 800 })} /></Field>
          <div className="mt-4">
            <span className="mb-1.5 block text-xs font-medium text-fg">Description (optional)</span>
            <MarkdownField {...register('descriptionMd')} value={watch('descriptionMd')} rows={6} />
          </div>
        </Card>
      </div>
      <div className="space-y-6">
        <Card title="Attribution">
          <div className="space-y-4">
            <Field label="Authors"><Input {...register('authors')} /></Field>
            <Field label="Publisher"><Input {...register('publisher')} /></Field>
            <Field label="Year" error={err.publishedYear?.message}><Input inputMode="numeric" {...register('publishedYear', { pattern: { value: /^\d{4}$/, message: 'Four-digit year' } })} /></Field>
            <Field label="License" hint="Only share PDFs you have the right to publish."><Input {...register('license')} placeholder="e.g. Public domain (NASA), CC BY 4.0" /></Field>
            <Field label="Original source URL"><Input type="url" {...register('sourceUrl')} placeholder="https://" /></Field>
          </div>
        </Card>
        <Card title="Cover image (optional)">
          {img ? <img src={img.thumbnailUrl ?? img.url} alt="" className="mb-3 aspect-[3/4] w-32 rounded-lg object-cover" /> : <p className="mb-3 text-xs text-muted">A styled cover is generated when none is set.</p>}
          <div className="flex gap-2">
            <Button type="button" onClick={() => setPicker('cover')}>{img ? 'Replace' : 'Choose image'}</Button>
            {img && <Button type="button" variant="ghost" onClick={() => { setImg(null); setValue('coverMediaId', '', { shouldDirty: true }); }}>Remove</Button>}
          </div>
        </Card>
        <Card title="Display & SEO">
          <div className="space-y-4">
            <Checkbox label="Featured" {...register('isFeatured')} />
            <Field label="Display order"><Input type="number" {...register('sortOrder', { valueAsNumber: true })} /></Field>
            <Field label="SEO title" hint="Aim for 50–60 characters, with the main keyword near the start."><Input maxLength={160} {...register('seoTitle')} /></Field>
            <Field label="SEO description" hint="Aim for 120–160 characters. Google cuts off anything longer."><Textarea rows={3} maxLength={320} className="font-sans" {...register('seoDescription')} /></Field>
          </div>
        </Card>
      </div>
      <MediaPicker
        open={picker === 'pdf'}
        kind="document"
        title="Select or upload a PDF"
        onClose={() => setPicker(null)}
        onSelect={(m) => {
          if (m.mimeType !== 'application/pdf') {
            toast.error('That file is not a PDF. It was saved to the media library, but documents need a PDF.');
            return;
          }
          setPdf(m);
          setValue('fileMediaId', m.id, { shouldDirty: true, shouldValidate: true });
        }}
      />
      <MediaPicker open={picker === 'cover'} title="Select cover image" onClose={() => setPicker(null)} onSelect={(m) => { setImg(m); setValue('coverMediaId', m.id, { shouldDirty: true }); }} />
    </form>
  );
}

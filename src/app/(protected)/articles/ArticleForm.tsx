'use client';
/* eslint-disable @typescript-eslint/no-explicit-any, @next/next/no-img-element */
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { useUnsavedChanges } from '@/lib/hooks';
import { Button, Card, Checkbox, Field, Input, Select, Textarea } from '@/components/ui';
import { MarkdownField } from '@/components/MarkdownField';
import { MediaPicker } from '@/components/MediaPicker';

export interface ArticleValues {
  title: string;
  slug: string;
  kind: string;
  summary: string;
  contentMd: string;
  coverMediaId: string;
  tags: string;
  isFeatured: boolean;
  seoTitle: string;
  seoDescription: string;
}

export const toArticleValues = (a: any | null): ArticleValues => ({
  title: a?.title ?? '',
  slug: a?.slug ?? '',
  kind: a?.kind ?? 'article',
  summary: a?.summary ?? '',
  contentMd: a?.contentMd ?? '',
  coverMediaId: a?.coverMediaId ?? '',
  tags: (a?.tags ?? []).join(', '),
  isFeatured: !!a?.isFeatured,
  seoTitle: a?.seoTitle ?? '',
  seoDescription: a?.seoDescription ?? '',
});

export function toArticlePayload(v: ArticleValues, isCreate: boolean) {
  const nul = isCreate ? undefined : null;
  const out: Record<string, unknown> = {
    title: v.title.trim(),
    kind: v.kind,
    summary: v.summary.trim() || nul,
    contentMd: v.contentMd.trim() || nul,
    coverMediaId: v.coverMediaId || nul,
    tags: v.tags.split(',').map((t) => t.trim().toLowerCase().replace(/[^a-z0-9-]+/g, '-')).filter(Boolean),
    isFeatured: v.isFeatured,
    seoTitle: v.seoTitle.trim() || nul,
    seoDescription: v.seoDescription.trim() || nul,
  };
  if (v.slug.trim()) out.slug = v.slug.trim();
  if (isCreate) for (const k of Object.keys(out)) if (out[k] === undefined) delete out[k];
  return out;
}

export function ArticleForm({ initial, coverUrl, onSubmit, formId, onDirtyChange }: { initial: ArticleValues; coverUrl?: string | null; onSubmit: (v: ArticleValues) => void; formId: string; onDirtyChange?: (d: boolean) => void }) {
  const { register, handleSubmit, reset, watch, setValue, formState } = useForm<ArticleValues>({ defaultValues: initial });
  const [picker, setPicker] = useState(false);
  const [preview, setPreview] = useState<string | null>(coverUrl ?? null);
  useEffect(() => {
    reset(initial);
    setPreview(coverUrl ?? null);
  }, [initial, coverUrl, reset]);
  useEffect(() => onDirtyChange?.(formState.isDirty), [formState.isDirty, onDirtyChange]);
  useUnsavedChanges(formState.isDirty);
  return (
    <form id={formId} onSubmit={handleSubmit(onSubmit)} className="grid gap-6 xl:grid-cols-3" noValidate>
      <Card title="Content" className="xl:col-span-2">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Title" required error={formState.errors.title?.message}><Input {...register('title', { required: 'Title is required' })} /></Field>
          <Field label="Slug" hint="Generated when empty."><Input {...register('slug', { pattern: /^[a-z0-9]+(-[a-z0-9]+)*$/ })} /></Field>
        </div>
        <Field label="Summary" hint="Required to publish." className="mt-4"><Textarea rows={2} className="font-sans" {...register('summary', { maxLength: 600 })} /></Field>
        <div className="mt-4">
          <span className="mb-1.5 block text-xs font-medium text-fg">Body</span>
          <MarkdownField {...register('contentMd')} value={watch('contentMd')} rows={18} />
        </div>
      </Card>
      <div className="space-y-6">
        <Card title="Classification">
          <div className="space-y-4">
            <Field label="Kind">
              <Select {...register('kind')}>
                <option value="article">Article</option>
                <option value="discovery">Discovery</option>
                <option value="educational">Educational content</option>
              </Select>
            </Field>
            <Field label="Tags" hint="Comma separated. Use body or mission slugs (e.g. mars, europa-clipper) to link related pages."><Input {...register('tags')} /></Field>
            <Checkbox label="Featured" {...register('isFeatured')} />
          </div>
        </Card>
        <Card title="Cover image">
          {preview ? <img src={preview} alt="" className="mb-3 aspect-video w-full rounded-lg object-cover" /> : <p className="mb-3 text-xs text-muted">No cover image.</p>}
          <div className="flex gap-2">
            <Button type="button" onClick={() => setPicker(true)}>{preview ? 'Replace' : 'Choose image'}</Button>
            {preview && <Button type="button" variant="ghost" onClick={() => { setValue('coverMediaId', '', { shouldDirty: true }); setPreview(null); }}>Remove</Button>}
          </div>
          <MediaPicker open={picker} onClose={() => setPicker(false)} onSelect={(m) => { setValue('coverMediaId', m.id, { shouldDirty: true }); setPreview(m.thumbnailUrl ?? m.url); }} />
        </Card>
        <Card title="SEO">
          <div className="space-y-4">
            <Field label="SEO title" hint="Aim for 50–60 characters, with the main keyword near the start."><Input maxLength={160} {...register('seoTitle')} /></Field>
            <Field label="SEO description" hint="Aim for 120–160 characters. Google cuts off anything longer."><Textarea rows={3} maxLength={320} className="font-sans" {...register('seoDescription')} /></Field>
          </div>
        </Card>
      </div>
    </form>
  );
}

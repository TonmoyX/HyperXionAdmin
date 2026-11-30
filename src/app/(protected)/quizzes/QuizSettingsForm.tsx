'use client';
/* eslint-disable @typescript-eslint/no-explicit-any */
import { useQuery } from '@tanstack/react-query';
import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { api } from '@/lib/api';
import { useUnsavedChanges } from '@/lib/hooks';
import { Card, Checkbox, Field, Input, Select, Textarea } from '@/components/ui';
import { MarkdownField } from '@/components/MarkdownField';

export interface QuizValues {
  title: string;
  slug: string;
  categoryId: string;
  summary: string;
  descriptionMd: string;
  difficulty: string;
  timeLimitMinutes: string;
  passingPercentage: number;
  maxAttemptsPerUser: string;
  shuffleQuestions: boolean;
  shuffleOptions: boolean;
  showExplanations: boolean;
  availableFrom: string;
  availableUntil: string;
}

const local = (v?: string | null) => (v ? new Date(new Date(v).getTime() - new Date(v).getTimezoneOffset() * 60000).toISOString().slice(0, 16) : '');

export function toQuizValues(q: any | null): QuizValues {
  return {
    title: q?.title ?? '',
    slug: q?.slug ?? '',
    categoryId: q?.categoryId ?? '',
    summary: q?.summary ?? '',
    descriptionMd: q?.descriptionMd ?? '',
    difficulty: q?.difficulty ?? 'beginner',
    timeLimitMinutes: q?.timeLimitSeconds ? String(Math.round(q.timeLimitSeconds / 60)) : '',
    passingPercentage: q?.passingPercentage ?? 60,
    maxAttemptsPerUser: q?.maxAttemptsPerUser ? String(q.maxAttemptsPerUser) : '',
    shuffleQuestions: !!q?.shuffleQuestions,
    shuffleOptions: !!q?.shuffleOptions,
    showExplanations: q?.showExplanations ?? true,
    availableFrom: local(q?.availableFrom),
    availableUntil: local(q?.availableUntil),
  };
}

export function toQuizPayload(v: QuizValues, isCreate: boolean) {
  const nul = isCreate ? undefined : null;
  const out: Record<string, unknown> = {
    title: v.title.trim(),
    categoryId: v.categoryId || nul,
    summary: v.summary.trim() || nul,
    descriptionMd: v.descriptionMd.trim() || nul,
    difficulty: v.difficulty,
    timeLimitSeconds: v.timeLimitMinutes ? Math.round(Number(v.timeLimitMinutes) * 60) : nul,
    passingPercentage: Number(v.passingPercentage),
    maxAttemptsPerUser: v.maxAttemptsPerUser ? Number(v.maxAttemptsPerUser) : nul,
    shuffleQuestions: v.shuffleQuestions,
    shuffleOptions: v.shuffleOptions,
    showExplanations: v.showExplanations,
    availableFrom: v.availableFrom ? new Date(v.availableFrom).toISOString() : nul,
    availableUntil: v.availableUntil ? new Date(v.availableUntil).toISOString() : nul,
  };
  if (v.slug.trim()) out.slug = v.slug.trim();
  if (isCreate) for (const k of Object.keys(out)) if (out[k] === undefined) delete out[k];
  return out;
}

export function QuizSettingsForm({ initial, onSubmit, formId, onDirtyChange }: { initial: QuizValues; onSubmit: (v: QuizValues) => void; formId: string; onDirtyChange?: (d: boolean) => void }) {
  const { register, handleSubmit, reset, watch, formState } = useForm<QuizValues>({ defaultValues: initial });
  const cats = useQuery({ queryKey: ['quiz-categories'], queryFn: () => api.get<{ id: string; name: string }[]>('/admin/quiz-categories') });
  useEffect(() => reset(initial), [initial, reset]);
  useEffect(() => onDirtyChange?.(formState.isDirty), [formState.isDirty, onDirtyChange]);
  useUnsavedChanges(formState.isDirty);
  return (
    <form id={formId} onSubmit={handleSubmit(onSubmit)} className="grid gap-6 xl:grid-cols-3" noValidate>
      <Card title="Quiz details" className="xl:col-span-2">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Title" required error={formState.errors.title?.message}><Input {...register('title', { required: 'Title is required' })} /></Field>
          <Field label="Slug" hint="Generated when empty."><Input {...register('slug', { pattern: /^[a-z0-9]+(-[a-z0-9]+)*$/ })} /></Field>
          <Field label="Category">
            <Select {...register('categoryId')}>
              <option value="">— None —</option>
              {cats.data?.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </Select>
          </Field>
          <Field label="Difficulty">
            <Select {...register('difficulty')}>
              <option value="beginner">Beginner</option>
              <option value="intermediate">Intermediate</option>
              <option value="advanced">Advanced</option>
            </Select>
          </Field>
        </div>
        <Field label="Summary" className="mt-4"><Textarea rows={2} className="font-sans" {...register('summary')} /></Field>
        <div className="mt-4">
          <span className="mb-1.5 block text-xs font-medium text-fg">Introduction</span>
          <MarkdownField {...register('descriptionMd')} value={watch('descriptionMd')} rows={5} />
        </div>
      </Card>
      <Card title="Rules">
        <div className="space-y-4">
          <Field label="Time limit (minutes)" hint="Empty = no limit. Enforced server-side."><Input type="number" min={1} {...register('timeLimitMinutes')} /></Field>
          <Field label="Pass mark (%)"><Input type="number" min={0} max={100} {...register('passingPercentage', { valueAsNumber: true })} /></Field>
          <Field label="Max attempts per visitor" hint="Empty = unlimited."><Input type="number" min={1} {...register('maxAttemptsPerUser')} /></Field>
          <Field label="Available from"><Input type="datetime-local" {...register('availableFrom')} /></Field>
          <Field label="Available until"><Input type="datetime-local" {...register('availableUntil')} /></Field>
          <Checkbox label="Shuffle questions" {...register('shuffleQuestions')} />
          <Checkbox label="Shuffle answer options" {...register('shuffleOptions')} />
          <Checkbox label="Show answers & explanations on results" {...register('showExplanations')} />
        </div>
      </Card>
    </form>
  );
}

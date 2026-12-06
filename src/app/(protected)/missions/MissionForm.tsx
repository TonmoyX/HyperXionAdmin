'use client';
/* eslint-disable @typescript-eslint/no-explicit-any */
import { useQuery } from '@tanstack/react-query';
import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { api } from '@/lib/api';
import { label, toDateInput } from '@/lib/format';
import { useUnsavedChanges } from '@/lib/hooks';
import { Card, Checkbox, Field, Input, Select, Textarea } from '@/components/ui';
import { MarkdownField } from '@/components/MarkdownField';

export interface MissionFormValues {
  missionCode: string;
  title: string;
  slug: string;
  missionType: string;
  organization: string;
  category: string;
  destination: string;
  summary: string;
  descriptionMd: string;
  objectives: string;
  operationalStatus: string;
  progressPercent: number;
  plannedStartDate: string;
  launchDate: string;
  targetCompletionDate: string;
  completionDate: string;
  seoTitle: string;
  seoDescription: string;
  isFeatured: boolean;
  sortOrder: number;
}

/** Allowed operational transitions — mirrors the backend state machine. */
export const TRANSITIONS: Record<string, string[]> = {
  planned: ['in_progress', 'on_hold', 'cancelled'],
  in_progress: ['on_hold', 'completed', 'cancelled'],
  on_hold: ['planned', 'in_progress', 'cancelled'],
  completed: [],
  cancelled: ['planned'],
};

export const MISSION_TYPES: [string, string][] = [
  ['real_world', 'Real-world mission (identify organization)'],
  ['historical', 'Historical mission'],
  ['conceptual', 'HyperXion conceptual project'],
  ['research_plan', 'HyperXion research plan'],
  ['proposed', 'Proposed future mission'],
];

export function toMissionValues(m: any | null): MissionFormValues {
  const s = (v: unknown) => (v === null || v === undefined ? '' : String(v));
  return {
    missionCode: s(m?.missionCode),
    title: s(m?.title),
    slug: s(m?.slug),
    missionType: m?.missionType ?? 'conceptual',
    organization: s(m?.organization),
    category: s(m?.category),
    destination: s(m?.destination),
    summary: s(m?.summary),
    descriptionMd: s(m?.descriptionMd),
    objectives: (m?.objectives ?? []).join('\n'),
    operationalStatus: m?.operationalStatus ?? 'planned',
    progressPercent: m?.progressPercent ?? 0,
    plannedStartDate: toDateInput(m?.plannedStartDate),
    launchDate: toDateInput(m?.launchDate),
    targetCompletionDate: toDateInput(m?.targetCompletionDate),
    completionDate: toDateInput(m?.completionDate),
    seoTitle: s(m?.seoTitle),
    seoDescription: s(m?.seoDescription),
    isFeatured: !!m?.isFeatured,
    sortOrder: m?.sortOrder ?? 0,
  };
}

export function toMissionPayload(v: MissionFormValues, isCreate: boolean) {
  const t = (x: string) => (x.trim() === '' ? (isCreate ? undefined : null) : x.trim());
  const d = (x: string) => (x ? x : isCreate ? undefined : null);
  const out: Record<string, unknown> = {
    missionCode: v.missionCode.trim().toUpperCase(),
    title: v.title.trim(),
    missionType: v.missionType,
    organization: t(v.organization),
    category: t(v.category),
    destination: t(v.destination),
    summary: t(v.summary),
    descriptionMd: t(v.descriptionMd),
    objectives: v.objectives.split('\n').map((x) => x.trim()).filter(Boolean),
    operationalStatus: v.operationalStatus,
    progressPercent: Number(v.progressPercent),
    plannedStartDate: d(v.plannedStartDate),
    launchDate: d(v.launchDate),
    targetCompletionDate: d(v.targetCompletionDate),
    completionDate: d(v.completionDate),
    seoTitle: t(v.seoTitle),
    seoDescription: t(v.seoDescription),
    isFeatured: v.isFeatured,
    sortOrder: Number(v.sortOrder || 0),
  };
  if (v.slug.trim()) out.slug = v.slug.trim();
  if (isCreate) for (const k of Object.keys(out)) if (out[k] === undefined) delete out[k];
  return out;
}

export function MissionForm({ initial, onSubmit, formId, onDirtyChange, currentStatus }: { initial: MissionFormValues; onSubmit: (v: MissionFormValues) => void; formId: string; onDirtyChange?: (d: boolean) => void; currentStatus?: string }) {
  const { register, handleSubmit, reset, watch, formState } = useForm<MissionFormValues>({ defaultValues: initial });
  const cats = useQuery({ queryKey: ['missions', 'categories'], queryFn: () => api.get<string[]>('/admin/missions/categories') });
  useEffect(() => reset(initial), [initial, reset]);
  useEffect(() => onDirtyChange?.(formState.isDirty), [formState.isDirty, onDirtyChange]);
  useUnsavedChanges(formState.isDirty);
  const err = formState.errors;
  const allowed = currentStatus ? [currentStatus, ...TRANSITIONS[currentStatus]] : Object.keys(TRANSITIONS);
  const progress = watch('progressPercent');

  return (
    <form id={formId} onSubmit={handleSubmit(onSubmit)} className="grid gap-6 xl:grid-cols-3" noValidate>
      <div className="space-y-6 xl:col-span-2">
        <Card title="Identity">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Mission name" required error={err.title?.message}><Input {...register('title', { required: 'Name is required' })} aria-invalid={!!err.title} /></Field>
            <Field label="Mission code" required hint="Uppercase letters, digits, hyphens." error={err.missionCode?.message}>
              <Input {...register('missionCode', { required: 'Code is required', pattern: { value: /^[A-Za-z0-9][A-Za-z0-9-]{1,39}$/, message: '2–40 letters, digits or hyphens' } })} className="font-mono uppercase" aria-invalid={!!err.missionCode} />
            </Field>
            <Field label="Slug" hint="Generated from the name when empty." error={err.slug?.message}>
              <Input {...register('slug', { pattern: { value: /^[a-z0-9]+(-[a-z0-9]+)*$/, message: 'Lowercase letters, digits, hyphens' } })} />
            </Field>
            <Field label="Classification" required hint="Controls how the mission is labelled publicly.">
              <Select {...register('missionType')}>{MISSION_TYPES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</Select>
            </Field>
            <Field label="Organization" hint={watch('missionType') === 'real_world' ? 'Required for real-world missions.' : undefined}><Input {...register('organization')} /></Field>
            <Field label="Category">
              <Input list="mission-categories" {...register('category')} placeholder="e.g. Planetary Rover" />
              <datalist id="mission-categories">{cats.data?.map((c) => <option key={c} value={c} />)}</datalist>
            </Field>
            <Field label="Destination" className="sm:col-span-2"><Input {...register('destination')} placeholder="e.g. Mars" /></Field>
          </div>
        </Card>
        <Card title="Overview">
          <Field label="Summary" hint="Shown on cards. Required to publish."><Textarea rows={2} className="font-sans" {...register('summary', { maxLength: 600 })} /></Field>
          <Field label="Objectives" hint="One objective per line." className="mt-4"><Textarea rows={4} className="font-sans" {...register('objectives')} /></Field>
          <div className="mt-4">
            <span className="mb-1.5 block text-xs font-medium text-fg">Detailed description</span>
            <MarkdownField {...register('descriptionMd')} value={watch('descriptionMd')} rows={10} />
          </div>
        </Card>
      </div>
      <div className="space-y-6">
        <Card title="Status & progress">
          <div className="space-y-4">
            <Field label="Operational status" hint={currentStatus === 'completed' ? 'Completed missions are final.' : 'Only valid transitions are listed.'}>
              <Select {...register('operationalStatus')}>{allowed.map((s) => <option key={s} value={s}>{label(s)}</option>)}</Select>
            </Field>
            <Field label={`Progress — ${progress}%`} hint="Completing a mission sets progress to 100%.">
              <input type="range" min={0} max={100} step={1} {...register('progressPercent', { valueAsNumber: true })} className="w-full accent-sky-400" />
            </Field>
          </div>
        </Card>
        <Card title="Dates">
          <div className="grid gap-4">
            <Field label="Planned start"><Input type="date" {...register('plannedStartDate')} /></Field>
            <Field label="Launch"><Input type="date" {...register('launchDate')} /></Field>
            <Field label="Target completion"><Input type="date" {...register('targetCompletionDate')} /></Field>
            <Field label="Completion"><Input type="date" {...register('completionDate')} /></Field>
          </div>
        </Card>
        <Card title="Display & SEO">
          <div className="space-y-4">
            <Checkbox label="Featured on homepage" {...register('isFeatured')} />
            <Field label="Display order"><Input type="number" {...register('sortOrder', { valueAsNumber: true })} /></Field>
            <Field label="SEO title" hint="Aim for 50–60 characters, with the main keyword near the start."><Input maxLength={160} {...register('seoTitle')} /></Field>
            <Field label="SEO description" hint="Aim for 120–160 characters. Google cuts off anything longer."><Textarea rows={3} maxLength={320} className="font-sans" {...register('seoDescription')} /></Field>
          </div>
        </Card>
      </div>
    </form>
  );
}

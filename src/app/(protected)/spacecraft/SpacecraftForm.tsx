'use client';
/* eslint-disable @typescript-eslint/no-explicit-any */
import { useQuery } from '@tanstack/react-query';
import { useEffect } from 'react';
import { useFieldArray, useForm } from 'react-hook-form';
import { api } from '@/lib/api';
import { label, toDateInput } from '@/lib/format';
import { useUnsavedChanges } from '@/lib/hooks';
import { Button, Card, Checkbox, Field, Input, Select, Textarea } from '@/components/ui';
import { MarkdownField } from '@/components/MarkdownField';

const TYPES = ['probe', 'orbiter', 'lander', 'rover', 'space_telescope', 'space_station', 'crewed_capsule', 'other'];
const STATUSES = ['planned', 'active', 'completed', 'retired', 'lost'];

export interface CraftValues {
  name: string;
  slug: string;
  spacecraftType: string;
  missionStatus: string;
  operator: string;
  destination: string;
  missionId: string;
  shortDescription: string;
  descriptionMd: string;
  launchDate: string;
  endDate: string;
  launchVehicle: string;
  massKg: string;
  powerSource: string;
  specs: { label: string; value: string }[];
  facts: string;
  sources: { title: string; url: string; publisher: string }[];
  seoTitle: string;
  seoDescription: string;
  isFeatured: boolean;
  sortOrder: number;
}

export function toCraftValues(c: any | null): CraftValues {
  const s = (v: unknown) => (v === null || v === undefined ? '' : String(v));
  return {
    name: s(c?.name),
    slug: s(c?.slug),
    spacecraftType: c?.spacecraftType ?? 'probe',
    missionStatus: c?.missionStatus ?? 'active',
    operator: s(c?.operator),
    destination: s(c?.destination),
    missionId: s(c?.missionId),
    shortDescription: s(c?.shortDescription),
    descriptionMd: s(c?.descriptionMd),
    launchDate: toDateInput(c?.launchDate),
    endDate: toDateInput(c?.endDate),
    launchVehicle: s(c?.launchVehicle),
    massKg: s(c?.massKg),
    powerSource: s(c?.powerSource),
    specs: (c?.specs ?? []).map((x: any) => ({ label: s(x.label), value: s(x.value) })),
    facts: (c?.interestingFacts ?? []).join('\n'),
    sources: (c?.scientificSources ?? []).map((x: any) => ({ title: s(x.title), url: s(x.url), publisher: s(x.publisher) })),
    seoTitle: s(c?.seoTitle),
    seoDescription: s(c?.seoDescription),
    isFeatured: !!c?.isFeatured,
    sortOrder: c?.sortOrder ?? 0,
  };
}

export function toCraftPayload(v: CraftValues, isCreate: boolean) {
  const t = (x: string) => (x.trim() === '' ? (isCreate ? undefined : null) : x.trim());
  const out: Record<string, unknown> = {
    name: v.name.trim(),
    spacecraftType: v.spacecraftType,
    missionStatus: v.missionStatus,
    operator: t(v.operator),
    destination: t(v.destination),
    missionId: v.missionId || (isCreate ? undefined : null),
    shortDescription: t(v.shortDescription),
    descriptionMd: t(v.descriptionMd),
    launchDate: v.launchDate || (isCreate ? undefined : null),
    endDate: v.endDate || (isCreate ? undefined : null),
    launchVehicle: t(v.launchVehicle),
    massKg: v.massKg.trim() === '' ? (isCreate ? undefined : null) : Number(v.massKg),
    powerSource: t(v.powerSource),
    specs: v.specs.filter((x) => x.label.trim() && x.value.trim()).map((x) => ({ label: x.label.trim(), value: x.value.trim() })),
    interestingFacts: v.facts.split('\n').map((x) => x.trim()).filter(Boolean),
    scientificSources: v.sources.filter((x) => x.title.trim()).map((x) => Object.fromEntries(Object.entries(x).filter(([, val]) => val.trim()))),
    seoTitle: t(v.seoTitle),
    seoDescription: t(v.seoDescription),
    isFeatured: v.isFeatured,
    sortOrder: Number(v.sortOrder || 0),
  };
  if (v.slug.trim()) out.slug = v.slug.trim();
  if (isCreate) for (const k of Object.keys(out)) if (out[k] === undefined) delete out[k];
  return out;
}

export function SpacecraftForm({ initial, onSubmit, formId, onDirtyChange }: { initial: CraftValues; onSubmit: (v: CraftValues) => void; formId: string; onDirtyChange?: (d: boolean) => void }) {
  const { register, handleSubmit, reset, watch, control, formState } = useForm<CraftValues>({ defaultValues: initial });
  const specs = useFieldArray({ control, name: 'specs' });
  const sources = useFieldArray({ control, name: 'sources' });
  const missions = useQuery({ queryKey: ['missions', 'picker'], queryFn: () => api.list<{ id: string; title: string; missionCode: string }>('/admin/missions?limit=100') });
  useEffect(() => reset(initial), [initial, reset]);
  useEffect(() => onDirtyChange?.(formState.isDirty), [formState.isDirty, onDirtyChange]);
  useUnsavedChanges(formState.isDirty);
  const err = formState.errors;
  return (
    <form id={formId} onSubmit={handleSubmit(onSubmit)} className="grid gap-6 xl:grid-cols-3" noValidate>
      <div className="space-y-6 xl:col-span-2">
        <Card title="Identity">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Name" required error={err.name?.message}><Input {...register('name', { required: 'Name is required' })} aria-invalid={!!err.name} /></Field>
            <Field label="Slug" hint="Generated from the name when empty." error={err.slug?.message}><Input {...register('slug', { pattern: { value: /^[a-z0-9]+(-[a-z0-9]+)*$/, message: 'Lowercase letters, digits, hyphens' } })} /></Field>
            <Field label="Type"><Select {...register('spacecraftType')}>{TYPES.map((x) => <option key={x} value={x}>{label(x)}</option>)}</Select></Field>
            <Field label="Mission status"><Select {...register('missionStatus')}>{STATUSES.map((x) => <option key={x} value={x}>{label(x)}</option>)}</Select></Field>
            <Field label="Operator" hint="Agency or organisation, e.g. NASA / ESA"><Input {...register('operator')} /></Field>
            <Field label="Destination"><Input {...register('destination')} placeholder="e.g. Mars (Jezero Crater)" /></Field>
            <Field label="Linked mission" className="sm:col-span-2" hint="Shows the mission card with progress on the spacecraft page.">
              <Select {...register('missionId')}>
                <option value="">— None —</option>
                {missions.data?.items.map((m) => <option key={m.id} value={m.id}>{m.title} ({m.missionCode})</option>)}
              </Select>
            </Field>
          </div>
        </Card>
        <Card title="Overview">
          <Field label="Short description" hint="Shown on cards. Required to publish."><Textarea rows={2} className="font-sans" {...register('shortDescription', { maxLength: 500 })} /></Field>
          <div className="mt-4">
            <span className="mb-1.5 block text-xs font-medium text-fg">Description</span>
            <MarkdownField {...register('descriptionMd')} value={watch('descriptionMd')} rows={8} />
          </div>
          <Field label="Interesting facts" hint="One per line." className="mt-4"><Textarea rows={3} className="font-sans" {...register('facts')} /></Field>
        </Card>
        <Card title="Specifications" description="Free-form label / value pairs, e.g. Primary mirror → 6.5 m." actions={<Button type="button" onClick={() => specs.append({ label: '', value: '' })}>+ Add spec</Button>}>
          <div className="space-y-2">
            {specs.fields.map((f, i) => (
              <div key={f.id} className="grid gap-2 sm:grid-cols-[1fr_2fr_auto]">
                <Input placeholder="Label" {...register(`specs.${i}.label`)} />
                <Input placeholder="Value" {...register(`specs.${i}.value`)} />
                <Button type="button" variant="ghost" onClick={() => specs.remove(i)} aria-label="Remove spec">✕</Button>
              </div>
            ))}
            {!specs.fields.length && <p className="text-xs text-muted">No specifications yet.</p>}
          </div>
        </Card>
        <Card title="Sources" actions={<Button type="button" onClick={() => sources.append({ title: '', url: '', publisher: '' })}>+ Add source</Button>}>
          <div className="space-y-2">
            {sources.fields.map((f, i) => (
              <div key={f.id} className="grid gap-2 sm:grid-cols-[2fr_2fr_1fr_auto]">
                <Input placeholder="Title" {...register(`sources.${i}.title`)} />
                <Input placeholder="https://" {...register(`sources.${i}.url`)} />
                <Input placeholder="Publisher" {...register(`sources.${i}.publisher`)} />
                <Button type="button" variant="ghost" onClick={() => sources.remove(i)} aria-label="Remove source">✕</Button>
              </div>
            ))}
            {!sources.fields.length && <p className="text-xs text-muted">Cite where the figures come from.</p>}
          </div>
        </Card>
      </div>
      <div className="space-y-6">
        <Card title="Key facts">
          <div className="grid gap-4">
            <Field label="Launch date"><Input type="date" {...register('launchDate')} /></Field>
            <Field label="End date" hint="When the mission ended or contact was lost."><Input type="date" {...register('endDate')} /></Field>
            <Field label="Launch vehicle"><Input {...register('launchVehicle')} /></Field>
            <Field label="Mass (kg)" error={err.massKg?.message}><Input inputMode="decimal" {...register('massKg', { pattern: { value: /^\d*(\.\d+)?$/, message: 'Enter a number' } })} /></Field>
            <Field label="Power source"><Input {...register('powerSource')} /></Field>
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
    </form>
  );
}

'use client';
import { useQuery } from '@tanstack/react-query';
import { useEffect } from 'react';
import { useFieldArray, useForm } from 'react-hook-form';
import { api } from '@/lib/api';
import { useUnsavedChanges } from '@/lib/hooks';
import { Button, Card, Checkbox, Field, Input, Select, Textarea } from '@/components/ui';
import { MarkdownField } from '@/components/MarkdownField';

export interface BodyFormValues {
  name: string;
  slug: string;
  bodyType: string;
  parentBodyId: string;
  shortDescription: string;
  descriptionMd: string;
  diameterKm: string;
  massKg: string;
  meanDistanceFromSunKm: string;
  meanDistanceFromParentKm: string;
  orbitalPeriodDays: string;
  rotationPeriodHours: string;
  gravityMS2: string;
  meanTemperatureC: string;
  numberOfMoons: string;
  isSolarSystem: boolean;
  distanceFromEarthLy: string;
  diameterLy: string;
  classification: string;
  constellation: string;
  spectralType: string;
  atmosphereSummary: string;
  compositionSummary: string;
  discoveryInformation: string;
  facts: string;
  scientificSources: { title: string; url: string; publisher: string; accessedAt: string }[];
  seoTitle: string;
  seoDescription: string;
  isFeatured: boolean;
  sortOrder: string;
}

const NUMERIC = ['diameterKm', 'meanDistanceFromSunKm', 'meanDistanceFromParentKm', 'orbitalPeriodDays', 'rotationPeriodHours', 'gravityMS2', 'meanTemperatureC'] as const;

/* eslint-disable @typescript-eslint/no-explicit-any */
export function toFormValues(b: any | null): BodyFormValues {
  const s = (v: unknown) => (v === null || v === undefined ? '' : String(v));
  return {
    name: s(b?.name),
    slug: s(b?.slug),
    bodyType: b?.bodyType ?? 'planet',
    parentBodyId: s(b?.parentBodyId),
    shortDescription: s(b?.shortDescription),
    descriptionMd: s(b?.descriptionMd),
    diameterKm: s(b?.diameterKm),
    massKg: s(b?.massKg),
    meanDistanceFromSunKm: s(b?.meanDistanceFromSunKm),
    meanDistanceFromParentKm: s(b?.meanDistanceFromParentKm),
    orbitalPeriodDays: s(b?.orbitalPeriodDays),
    rotationPeriodHours: s(b?.rotationPeriodHours),
    gravityMS2: s(b?.gravityMS2),
    meanTemperatureC: s(b?.meanTemperatureC),
    numberOfMoons: s(b?.numberOfMoons),
    isSolarSystem: b ? !!b.isSolarSystem : true,
    distanceFromEarthLy: s(b?.distanceFromEarthLy),
    diameterLy: s(b?.diameterLy),
    classification: s(b?.classification),
    constellation: s(b?.constellation),
    spectralType: s(b?.spectralType),
    atmosphereSummary: s(b?.atmosphereSummary),
    compositionSummary: s(b?.compositionSummary),
    discoveryInformation: s(b?.discoveryInformation),
    facts: (b?.interestingFacts ?? []).join('\n'),
    scientificSources: (b?.scientificSources ?? []).map((x: any) => ({ title: s(x.title), url: s(x.url), publisher: s(x.publisher), accessedAt: s(x.accessedAt) })),
    seoTitle: s(b?.seoTitle),
    seoDescription: s(b?.seoDescription),
    isFeatured: !!b?.isFeatured,
    sortOrder: s(b?.sortOrder ?? 0),
  };
}

/** Converts form strings into the API payload (empty → null for nullable scientific fields). */
export function toPayload(v: BodyFormValues, isCreate: boolean) {
  const n = (x: string) => (x.trim() === '' ? null : Number(x));
  const t = (x: string) => (x.trim() === '' ? (isCreate ? undefined : null) : x.trim());
  const out: Record<string, unknown> = {
    name: v.name.trim(),
    bodyType: v.bodyType,
    parentBodyId: v.parentBodyId || null,
    shortDescription: t(v.shortDescription),
    descriptionMd: t(v.descriptionMd),
    massKg: v.massKg.trim() === '' ? null : v.massKg.trim(),
    numberOfMoons: n(v.numberOfMoons),
    isSolarSystem: v.isSolarSystem,
    distanceFromEarthLy: n(v.distanceFromEarthLy),
    diameterLy: n(v.diameterLy),
    classification: t(v.classification),
    constellation: t(v.constellation),
    spectralType: t(v.spectralType),
    atmosphereSummary: t(v.atmosphereSummary),
    compositionSummary: t(v.compositionSummary),
    discoveryInformation: t(v.discoveryInformation),
    interestingFacts: v.facts.split('\n').map((x) => x.trim()).filter(Boolean),
    scientificSources: v.scientificSources.filter((x) => x.title.trim()).map((x) => Object.fromEntries(Object.entries(x).filter(([, val]) => val.trim()))),
    seoTitle: t(v.seoTitle),
    seoDescription: t(v.seoDescription),
    isFeatured: v.isFeatured,
    sortOrder: Number(v.sortOrder || 0),
  };
  for (const k of NUMERIC) out[k] = n(v[k]);
  if (v.slug.trim()) out.slug = v.slug.trim();
  if (isCreate) for (const k of Object.keys(out)) if (out[k] === null || out[k] === undefined) delete out[k];
  return out;
}

export function BodyForm({ initial, onSubmit, submitting, formId, onDirtyChange, excludeId }: { initial: BodyFormValues; onSubmit: (v: BodyFormValues) => void; submitting?: boolean; formId: string; onDirtyChange?: (d: boolean) => void; excludeId?: string }) {
  const { register, handleSubmit, control, reset, watch, formState } = useForm<BodyFormValues>({ defaultValues: initial });
  const sources = useFieldArray({ control, name: 'scientificSources' });
  const parents = useQuery({ queryKey: ['bodies', 'parents'], queryFn: () => api.list<{ id: string; name: string; bodyType: string }>('/admin/celestial-bodies?limit=100') });
  useEffect(() => reset(initial), [initial, reset]);
  useEffect(() => onDirtyChange?.(formState.isDirty), [formState.isDirty, onDirtyChange]);
  useUnsavedChanges(formState.isDirty);
  const isMoon = watch('bodyType') === 'moon';
  const err = formState.errors;
  const num = { pattern: { value: /^-?\d*(\.\d+)?$/, message: 'Enter a number' } };

  return (
    <form id={formId} onSubmit={handleSubmit(onSubmit)} className="grid gap-6 xl:grid-cols-3" noValidate>
      <div className="space-y-6 xl:col-span-2">
        <Card title="Basic information">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Name" required error={err.name?.message}>
              <Input {...register('name', { required: 'Name is required', maxLength: 120 })} aria-invalid={!!err.name} />
            </Field>
            <Field label="Slug" hint="Auto-generated from the name when empty." error={err.slug?.message}>
              <Input {...register('slug', { pattern: { value: /^[a-z0-9]+(-[a-z0-9]+)*$/, message: 'Lowercase letters, digits and hyphens' } })} aria-invalid={!!err.slug} placeholder="mars" />
            </Field>
            <Field label="Type" required>
              <Select {...register('bodyType')}>
                <option value="star">Star</option>
                <option value="planet">Planet</option>
                <option value="dwarf_planet">Dwarf planet</option>
                <option value="moon">Moon</option>
                <option value="black_hole">Black hole</option>
                <option value="comet">Comet</option>
                <option value="galaxy">Galaxy</option>
                <option value="other">Other</option>
              </Select>
            </Field>
            <Field label="Parent body" hint={isMoon ? 'The planet this moon orbits.' : 'Optional — e.g. the host galaxy of a black hole.'}>
              <Select {...register('parentBodyId')}>
                <option value="">— None —</option>
                {parents.data?.items.filter((p) => p.id !== excludeId && p.bodyType !== 'moon').map((p) => (
                  <option key={p.id} value={p.id}>{p.name}</option>
                ))}
              </Select>
            </Field>
          </div>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <Field label="Classification" hint="e.g. Supermassive black hole, Red supergiant, Jupiter-family comet"><Input {...register('classification')} maxLength={120} /></Field>
            <Field label="Constellation"><Input {...register('constellation')} maxLength={80} /></Field>
          </div>
          <div className="mt-4">
            <Checkbox label="Part of our Solar System" hint="Untick for other stars, galaxies and black holes. Planets, moons, comets and the Sun stay ticked." {...register('isSolarSystem')} />
          </div>
          <Field label="Short description" hint="Shown on cards and as the default meta description. Required to publish." className="mt-4">
            <Textarea rows={2} {...register('shortDescription', { maxLength: 500 })} className="font-sans" />
          </Field>
          <div className="mt-4">
            <span className="mb-1.5 block text-xs font-medium text-fg">Full description</span>
            <MarkdownField {...register('descriptionMd')} value={watch('descriptionMd')} rows={10} />
          </div>
        </Card>

        <Card title="Scientific data" description="Use verified values with explicit units. Leave unknown values empty — never estimate from display text.">
          <div className="grid gap-4 sm:grid-cols-3">
            <Field label="Diameter (km)" hint="Black holes: event-horizon diameter. Comets: nucleus." error={err.diameterKm?.message}><Input inputMode="decimal" {...register('diameterKm', num)} /></Field>
            <Field label="Mass (kg)" hint="e.g. 6.42e23" error={err.massKg?.message}>
              <Input {...register('massKg', { pattern: { value: /^(\d+(\.\d+)?([eE]\+?\d+)?)?$/, message: 'Positive number, e.g. 6.42e23' } })} />
            </Field>
            <Field label="Known moons"><Input inputMode="numeric" {...register('numberOfMoons', { pattern: { value: /^\d*$/, message: 'Whole number' } })} /></Field>
            <Field label="Distance from Earth (light-years)" hint="Stars and black holes" error={err.distanceFromEarthLy?.message}><Input inputMode="decimal" {...register('distanceFromEarthLy', num)} /></Field>
            <Field label="Diameter (light-years)" hint="Galaxies" error={err.diameterLy?.message}><Input inputMode="decimal" {...register('diameterLy', num)} /></Field>
            <Field label="Spectral type / morphology" hint="Stars: A1V · Galaxies: SA(s)b"><Input {...register('spectralType')} maxLength={40} /></Field>
            <Field label="Mean distance from Sun (km)" error={err.meanDistanceFromSunKm?.message}><Input inputMode="decimal" {...register('meanDistanceFromSunKm', num)} /></Field>
            <Field label="Mean distance from parent (km)" error={err.meanDistanceFromParentKm?.message}><Input inputMode="decimal" {...register('meanDistanceFromParentKm', num)} /></Field>
            <Field label="Orbital period (Earth days)" error={err.orbitalPeriodDays?.message}><Input inputMode="decimal" {...register('orbitalPeriodDays', num)} /></Field>
            <Field label="Rotation period (hours)" hint="Negative = retrograde" error={err.rotationPeriodHours?.message}><Input inputMode="decimal" {...register('rotationPeriodHours', num)} /></Field>
            <Field label="Surface gravity (m/s²)" error={err.gravityMS2?.message}><Input inputMode="decimal" {...register('gravityMS2', num)} /></Field>
            <Field label="Mean temperature (°C)" error={err.meanTemperatureC?.message}><Input inputMode="decimal" {...register('meanTemperatureC', num)} /></Field>
          </div>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <Field label="Atmosphere"><Textarea rows={3} className="font-sans" {...register('atmosphereSummary')} /></Field>
            <Field label="Composition"><Textarea rows={3} className="font-sans" {...register('compositionSummary')} /></Field>
            <Field label="Discovery information"><Textarea rows={3} className="font-sans" {...register('discoveryInformation')} /></Field>
            <Field label="Interesting facts" hint="One fact per line."><Textarea rows={3} className="font-sans" {...register('facts')} /></Field>
          </div>
          <div className="mt-5">
            <div className="mb-2 flex items-center justify-between">
              <span className="text-xs font-medium text-fg">Scientific sources</span>
              <Button type="button" onClick={() => sources.append({ title: '', url: '', publisher: '', accessedAt: '' })}>+ Add source</Button>
            </div>
            <div className="space-y-2">
              {sources.fields.map((f, i) => (
                <div key={f.id} className="grid gap-2 rounded-lg border border-line/60 p-3 sm:grid-cols-[2fr_2fr_1fr_1fr_auto]">
                  <Input placeholder="Title" {...register(`scientificSources.${i}.title`)} />
                  <Input placeholder="https://" {...register(`scientificSources.${i}.url`)} />
                  <Input placeholder="Publisher" {...register(`scientificSources.${i}.publisher`)} />
                  <Input placeholder="Accessed" {...register(`scientificSources.${i}.accessedAt`)} />
                  <Button type="button" variant="ghost" onClick={() => sources.remove(i)} aria-label="Remove source">✕</Button>
                </div>
              ))}
              {!sources.fields.length && <p className="text-xs text-muted">No sources yet. Every published value should cite a source.</p>}
            </div>
          </div>
        </Card>
      </div>

      <div className="space-y-6">
        <Card title="Display">
          <div className="space-y-4">
            <Checkbox label="Featured" hint="Show on the homepage and Explore page." {...register('isFeatured')} />
            <Field label="Display order" hint="Lower numbers appear first.">
              <Input type="number" {...register('sortOrder')} />
            </Field>
          </div>
        </Card>
        <Card title="SEO">
          <div className="space-y-4">
            <Field label="SEO title" hint={`${watch('seoTitle')?.length ?? 0} characters. Aim for 50–60, main keyword first.`}><Input maxLength={160} {...register('seoTitle')} /></Field>
            <Field label="SEO description" hint={`${watch('seoDescription')?.length ?? 0} characters. Aim for 120–160; Google cuts off anything longer.`}><Textarea rows={3} maxLength={320} className="font-sans" {...register('seoDescription')} /></Field>
          </div>
        </Card>
        {submitting && <p className="text-xs text-muted">Saving…</p>}
      </div>
    </form>
  );
}

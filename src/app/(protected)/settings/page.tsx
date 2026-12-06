'use client';
import { useQuery } from '@tanstack/react-query';
import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useEffect, useState } from 'react';
import { api } from '@/lib/api';
import { useAction } from '@/lib/mutations';
import { useUnsavedChanges } from '@/lib/hooks';
import { Button, Card, Checkbox, ErrorState, Field, Input, LoadingRows, PageHeader, Select, Tabs, Textarea } from '@/components/ui';
import { MediaPicker } from '@/components/MediaPicker';

type Values = Record<string, Record<string, unknown>>;
type Tab = 'identity' | 'contact' | 'social' | 'announcement' | 'seo' | 'footer' | 'music';
const KEY: Record<Tab, string> = { identity: 'site.identity', contact: 'site.contact', social: 'site.social', announcement: 'site.announcement', seo: 'site.seo', footer: 'site.footer', music: 'site.music' };

const strip = (o: Record<string, unknown>) => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== '' && v !== undefined));

function SettingsInner() {
  const router = useRouter();
  const params = useSearchParams();
  const tab = (params.get('tab') as Tab) ?? 'identity';
  const { data, isLoading, isError, error } = useQuery({ queryKey: ['settings'], queryFn: () => api.get<{ values: Values }>('/admin/settings') });
  const [values, setValues] = useState<Values>({});
  const [dirty, setDirty] = useState(false);
  const [picker, setPicker] = useState<null | 'logoMediaId' | 'ogImageMediaId' | 'audioMediaId'>(null);
  useUnsavedChanges(dirty);
  useEffect(() => {
    if (data) {
      setValues(data.values);
      setDirty(false);
    }
  }, [data]);
  const save = useAction(() => api.patch('/admin/settings', { values: { [KEY[tab]]: prepare(tab, values[KEY[tab]] ?? {}) } }), { success: 'Settings saved — the website is updating.', invalidate: [['settings']] });

  if (isError) return <ErrorState error={error} />;
  if (isLoading) return <LoadingRows rows={6} />;
  const v = (values[KEY[tab]] ?? {}) as Record<string, unknown>;
  const set = (field: string, val: unknown) => {
    setValues({ ...values, [KEY[tab]]: { ...v, [field]: val } });
    setDirty(true);
  };
  const text = (field: string, lbl: string, opts: { hint?: string; max?: number; area?: boolean; type?: string } = {}) => (
    <Field label={lbl} hint={opts.hint}>
      {opts.area ? (
        <Textarea rows={3} className="font-sans" maxLength={opts.max} value={String(v[field] ?? '')} onChange={(e) => set(field, e.target.value)} />
      ) : (
        <Input type={opts.type ?? 'text'} maxLength={opts.max} value={String(v[field] ?? '')} onChange={(e) => set(field, e.target.value)} />
      )}
    </Field>
  );
  const media = (field: 'logoMediaId' | 'ogImageMediaId' | 'audioMediaId', lbl: string, hint?: string) => (
    <Field label={lbl} hint={hint}>
      <div className="flex gap-2">
        <Input readOnly value={String(v[field] ?? '')} placeholder="None" className="font-mono text-xs" />
        <Button type="button" onClick={() => setPicker(field)}>Choose</Button>
        {v[field] ? <Button type="button" variant="ghost" onClick={() => set(field, null)}>Clear</Button> : null}
      </div>
    </Field>
  );
  const links = (v.links as { label: string; href: string }[] | undefined) ?? [];

  return (
    <>
      <PageHeader title="Site settings" description="Website identity, announcements, SEO defaults and footer — no code deployment required." actions={<Button variant="primary" disabled={!dirty} loading={save.isPending} onClick={() => save.mutate(undefined)}>Save {tab}</Button>} />
      <Tabs<Tab>
        value={tab}
        onChange={(t) => {
          if (dirty && !window.confirm('Discard unsaved changes on this tab?')) return;
          if (data) setValues(data.values);
          setDirty(false);
          router.replace(`/settings?tab=${t}`);
        }}
        tabs={[
          { id: 'identity', label: 'Identity' },
          { id: 'contact', label: 'Contact' },
          { id: 'social', label: 'Social links' },
          { id: 'announcement', label: 'Announcement' },
          { id: 'seo', label: 'SEO' },
          { id: 'footer', label: 'Footer' },
          { id: 'music', label: 'Music' },
        ]}
      />
      <Card className="max-w-3xl">
        <div className="space-y-4">
          {tab === 'identity' && (
            <>
              {text('siteName', 'Site name', { max: 80 })}
              {text('tagline', 'Tagline', { max: 200 })}
              {media('logoMediaId', 'Logo image (optional)')}
            </>
          )}
          {tab === 'contact' && (
            <>
              {text('email', 'Public email', { type: 'email' })}
              {text('phone', 'Phone', { max: 40 })}
              {text('address', 'Address', { max: 300, area: true })}
            </>
          )}
          {tab === 'social' && (
            <div className="space-y-2">
              {links.map((l, i) => (
                <div key={i} className="flex gap-2">
                  <Input placeholder="Label" value={l.label} onChange={(e) => set('links', links.map((x, j) => (j === i ? { ...x, label: e.target.value } : x)))} />
                  <Input placeholder="https://" value={l.href} onChange={(e) => set('links', links.map((x, j) => (j === i ? { ...x, href: e.target.value } : x)))} />
                  <Button variant="ghost" onClick={() => set('links', links.filter((_, j) => j !== i))} aria-label="Remove link">✕</Button>
                </div>
              ))}
              <Button onClick={() => set('links', [...links, { label: '', href: 'https://' }])}>+ Add link</Button>
            </div>
          )}
          {tab === 'announcement' && (
            <>
              <Checkbox label="Show announcement bar" checked={!!v.enabled} onChange={(e) => set('enabled', e.target.checked)} />
              {text('message', 'Message', { max: 300, area: true })}
              {text('href', 'Link (optional)', { hint: '/path or https://' })}
              <Field label="Tone">
                <Select value={String(v.tone ?? 'info')} onChange={(e) => set('tone', e.target.value)}>
                  <option value="info">Info</option>
                  <option value="success">Success</option>
                  <option value="warning">Warning</option>
                </Select>
              </Field>
            </>
          )}
          {tab === 'seo' && (
            <>
              {text('defaultTitle', 'Default title', { max: 120 })}
              {text('titleTemplate', 'Title template', { hint: 'Use %s for the page title, e.g. "%s · HyperXion".', max: 120 })}
              {text('defaultDescription', 'Default description', { max: 320, area: true })}
              {media('ogImageMediaId', 'Default Open Graph image')}
              {text('twitterHandle', 'X / Twitter handle', { max: 40 })}
              {text('googleVerification', 'Google Search Console code', { hint: 'Only the content="…" value from the HTML-tag verification method.', max: 120 })}
              {text('bingVerification', 'Bing Webmaster code', { hint: 'Only the content="…" value from the msvalidate.01 meta tag.', max: 120 })}
            </>
          )}
          {tab === 'music' && (
            <>
              <p className="rounded-lg border border-amber-400/30 bg-amber-400/5 px-3 py-2 text-sm text-amber-100">
                Only use music you have the rights to play publicly (your own, licensed, or royalty-free). Film soundtracks are copyrighted.
              </p>
              <Checkbox label="Show the music on/off button in the website navbar" checked={!!v.enabled} onChange={(e) => set('enabled', e.target.checked)} />
              {media('audioMediaId', 'Music file', 'MP3, OGG, M4A or WAV — upload it in the picker. It loops; visitors start it with the navbar button.')}
              {text('title', 'Track title (shown as the button tooltip)', { max: 120 })}
              {text('credit', 'Credit / licence', { max: 200, hint: 'e.g. “Space Ambient” by … — CC BY 4.0' })}
              <Field label={`Volume: ${Number(v.volume ?? 40)}%`}>
                <input type="range" min={5} max={100} step={5} value={Number(v.volume ?? 40)} onChange={(e) => set('volume', Number(e.target.value))} className="w-full accent-sky-400" />
              </Field>
            </>
          )}
          {tab === 'footer' && (
            <>
              {text('text', 'Footer text', { max: 500, area: true })}
              {text('copyright', 'Copyright line', { max: 200 })}
            </>
          )}
        </div>
      </Card>
      <MediaPicker open={!!picker} kind={picker === 'audioMediaId' ? 'audio' : 'image'} title={picker === 'audioMediaId' ? 'Select music' : undefined} onClose={() => setPicker(null)} onSelect={(m) => picker && set(picker, m.id)} />
    </>
  );
}

function prepare(tab: Tab, v: Record<string, unknown>) {
  if (tab === 'social') return { links: ((v.links as { label: string; href: string }[]) ?? []).filter((l) => l.label.trim() && l.href.trim()) };
  if (tab === 'music') return { ...strip({ enabled: !!v.enabled, audioMediaId: v.audioMediaId, title: v.title, credit: v.credit }), enabled: !!v.enabled, volume: Number(v.volume ?? 40), ...(v.audioMediaId === null && { audioMediaId: null }) };
  if (tab === 'announcement') return strip({ enabled: !!v.enabled, message: String(v.message ?? ''), href: v.href, tone: v.tone ?? 'info' });
  const out = strip(v);
  for (const k of ['logoMediaId', 'ogImageMediaId']) if (v[k] === null) out[k] = null;
  return out;
}

export default function SettingsPage() {
  return (
    <Suspense fallback={<LoadingRows rows={6} />}>
      <SettingsInner />
    </Suspense>
  );
}

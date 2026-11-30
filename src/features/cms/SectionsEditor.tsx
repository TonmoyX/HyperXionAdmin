'use client';
import { useState } from 'react';
import { Button, Card, Field, Input, Select, Textarea } from '@/components/ui';
import { MarkdownField } from '@/components/MarkdownField';
import { MediaPicker } from '@/components/MediaPicker';
import { useConfirm } from '@/components/confirm';
import { SECTION_DEFS, type FieldDef } from './sections';

export interface EditableSection {
  uid: string;
  sectionKey: string;
  contentJson: Record<string, unknown>;
  isEnabled: boolean;
}

/** Ordered list of structured blocks: add, reorder, enable/disable, edit fields. */
export function SectionsEditor({ sections, onChange }: { sections: EditableSection[]; onChange: (s: EditableSection[]) => void }) {
  const [open, setOpen] = useState<string | null>(sections[0]?.uid ?? null);
  const [adding, setAdding] = useState('rich_text');
  const confirm = useConfirm();
  const update = (uid: string, patch: Partial<EditableSection>) => onChange(sections.map((s) => (s.uid === uid ? { ...s, ...patch } : s)));
  const move = (i: number, dir: -1 | 1) => {
    const next = [...sections];
    [next[i], next[i + dir]] = [next[i + dir], next[i]];
    onChange(next);
  };
  return (
    <div className="space-y-3">
      {sections.map((s, i) => {
        const def = SECTION_DEFS[s.sectionKey];
        const isOpen = open === s.uid;
        return (
          <section key={s.uid} className={`rounded-2xl border ${isOpen ? 'border-accent/50' : 'border-line/70'} bg-surface/80 ${s.isEnabled ? '' : 'opacity-60'}`}>
            <header className="flex items-center gap-3 px-4 py-3">
              <span className="w-6 text-xs tabular-nums text-muted">{i + 1}</span>
              <button type="button" className="min-w-0 flex-1 text-left" onClick={() => setOpen(isOpen ? null : s.uid)} aria-expanded={isOpen}>
                <p className="font-medium text-fg">{def?.label ?? s.sectionKey}</p>
                <p className="truncate text-xs text-muted">{String(s.contentJson.title ?? def?.description ?? '')}</p>
              </button>
              <label className="flex items-center gap-1.5 text-xs text-muted">
                <input type="checkbox" checked={s.isEnabled} onChange={(e) => update(s.uid, { isEnabled: e.target.checked })} className="accent-sky-400" />
                Visible
              </label>
              <Button type="button" variant="ghost" className="px-2" disabled={i === 0} onClick={() => move(i, -1)} aria-label="Move up">↑</Button>
              <Button type="button" variant="ghost" className="px-2" disabled={i === sections.length - 1} onClick={() => move(i, 1)} aria-label="Move down">↓</Button>
              <Button
                type="button"
                variant="ghost"
                className="px-2 text-red-300"
                aria-label="Remove section"
                onClick={async () => (await confirm({ title: `Remove “${def?.label}” section?`, message: 'The change takes effect when you save the page.', danger: true, confirmLabel: 'Remove' })) && onChange(sections.filter((x) => x.uid !== s.uid))}
              >
                ✕
              </Button>
            </header>
            {isOpen && def && (
              <div className="grid gap-4 border-t border-line/60 p-4 md:grid-cols-2">
                {def.fields.map((f) => (
                  <FieldEditor key={f.key} def={f} value={s.contentJson[f.key]} onChange={(v) => update(s.uid, { contentJson: { ...s.contentJson, [f.key]: v } })} />
                ))}
              </div>
            )}
          </section>
        );
      })}
      <Card>
        <div className="flex flex-wrap items-end gap-3">
          <Field label="Add section" className="min-w-64 flex-1">
            <Select value={adding} onChange={(e) => setAdding(e.target.value)}>
              {Object.entries(SECTION_DEFS).map(([k, d]) => <option key={k} value={k}>{d.label} — {d.description}</option>)}
            </Select>
          </Field>
          <Button
            type="button"
            variant="primary"
            onClick={() => {
              const uid = crypto.randomUUID();
              onChange([...sections, { uid, sectionKey: adding, contentJson: {}, isEnabled: true }]);
              setOpen(uid);
            }}
          >
            + Add
          </Button>
        </div>
      </Card>
    </div>
  );
}

function FieldEditor({ def, value, onChange }: { def: FieldDef; value: unknown; onChange: (v: unknown) => void }) {
  const [picker, setPicker] = useState(false);
  const wide = ['markdown', 'list', 'textarea'].includes(def.kind);
  const body = (() => {
    switch (def.kind) {
      case 'text':
      case 'email':
        return <Input type={def.kind === 'email' ? 'email' : 'text'} value={String(value ?? '')} maxLength={def.max} onChange={(e) => onChange(e.target.value)} />;
      case 'number':
        return <Input type="number" min={1} max={12} value={value === undefined ? '' : String(value)} onChange={(e) => onChange(e.target.value === '' ? undefined : Number(e.target.value))} />;
      case 'textarea':
        return <Textarea rows={3} className="font-sans" value={String(value ?? '')} maxLength={def.max} onChange={(e) => onChange(e.target.value)} />;
      case 'markdown':
        return <MarkdownField rows={6} value={String(value ?? '')} onChange={(e) => onChange(e.target.value)} />;
      case 'link': {
        const l = (value ?? {}) as { label?: string; href?: string };
        return (
          <div className="grid grid-cols-2 gap-2">
            <Input placeholder="Label" value={l.label ?? ''} onChange={(e) => onChange({ ...l, label: e.target.value })} />
            <Input placeholder="/path or https://" value={l.href ?? ''} onChange={(e) => onChange({ ...l, href: e.target.value })} />
          </div>
        );
      }
      case 'media':
        return (
          <div className="flex items-center gap-2">
            <Input value={String(value ?? '')} readOnly placeholder="No image selected" className="font-mono text-xs" />
            <Button type="button" onClick={() => setPicker(true)}>Choose</Button>
            {value ? <Button type="button" variant="ghost" onClick={() => onChange(undefined)}>Clear</Button> : null}
            <MediaPicker open={picker} onClose={() => setPicker(false)} onSelect={(m) => onChange(m.id)} />
          </div>
        );
      case 'list': {
        const items = (Array.isArray(value) ? value : []) as Record<string, string>[];
        const set = (i: number, k: string, v: string) => onChange(items.map((it, j) => (j === i ? { ...it, [k]: v } : it)));
        return (
          <div className="space-y-2">
            {items.map((it, i) => (
              <div key={i} className="flex items-start gap-2 rounded-lg border border-line/60 p-2">
                <div className="grid flex-1 gap-2 sm:grid-cols-2">
                  {def.item!.map((f) => (f.kind === 'textarea' ? <Textarea key={f.key} rows={2} className="font-sans sm:col-span-2" placeholder={f.label} value={it[f.key] ?? ''} onChange={(e) => set(i, f.key, e.target.value)} /> : <Input key={f.key} placeholder={f.label} value={it[f.key] ?? ''} onChange={(e) => set(i, f.key, e.target.value)} />))}
                </div>
                <Button type="button" variant="ghost" className="px-2" onClick={() => onChange(items.filter((_, j) => j !== i))} aria-label="Remove item">✕</Button>
              </div>
            ))}
            <Button type="button" onClick={() => onChange([...items, {}])}>+ Add item</Button>
          </div>
        );
      }
    }
  })();
  return (
    <div className={wide ? 'md:col-span-2' : ''}>
      <span className="mb-1.5 block text-xs font-medium text-fg">
        {def.label}
        {def.required && <span className="text-red-300"> *</span>}
      </span>
      {body}
      {def.hint && <span className="mt-1 block text-xs text-muted">{def.hint}</span>}
    </div>
  );
}

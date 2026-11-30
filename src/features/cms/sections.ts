/** Client-side descriptors for the structured CMS blocks validated by the API. */
export type FieldKind = 'text' | 'textarea' | 'markdown' | 'number' | 'link' | 'media' | 'email' | 'list';
export interface FieldDef {
  key: string;
  label: string;
  kind: FieldKind;
  required?: boolean;
  hint?: string;
  item?: FieldDef[];
  max?: number;
}

export const SECTION_DEFS: Record<string, { label: string; description: string; fields: FieldDef[] }> = {
  hero: {
    label: 'Hero',
    description: 'Large heading with call-to-action buttons.',
    fields: [
      { key: 'eyebrow', label: 'Eyebrow', kind: 'text', max: 80 },
      { key: 'title', label: 'Title', kind: 'text', required: true, max: 160 },
      { key: 'subtitle', label: 'Subtitle', kind: 'textarea', max: 500 },
      { key: 'primaryCta', label: 'Primary button', kind: 'link' },
      { key: 'secondaryCta', label: 'Secondary button', kind: 'link' },
      { key: 'backgroundMediaId', label: 'Background image', kind: 'media' },
      { key: 'imageMediaId', label: 'Side image (round)', kind: 'media' },
    ],
  },
  featured_bodies: { label: 'Featured celestial bodies', description: 'Cards of featured planets and objects.', fields: [{ key: 'title', label: 'Title', kind: 'text', required: true }, { key: 'subtitle', label: 'Subtitle', kind: 'textarea' }, { key: 'limit', label: 'Number of items (1–12)', kind: 'number' }] },
  featured_missions: { label: 'Featured missions', description: 'Selected mission cards with status.', fields: [{ key: 'title', label: 'Title', kind: 'text', required: true }, { key: 'subtitle', label: 'Subtitle', kind: 'textarea' }, { key: 'limit', label: 'Number of items (1–12)', kind: 'number' }] },
  latest_updates: { label: 'Latest mission updates', description: 'Chronological progress feed.', fields: [{ key: 'title', label: 'Title', kind: 'text', required: true }, { key: 'subtitle', label: 'Subtitle', kind: 'textarea' }, { key: 'limit', label: 'Number of items (1–12)', kind: 'number' }] },
  roadmap_highlights: { label: 'Roadmap highlights', description: 'Public roadmap items in progress or planned.', fields: [{ key: 'title', label: 'Title', kind: 'text', required: true }, { key: 'subtitle', label: 'Subtitle', kind: 'textarea' }, { key: 'limit', label: 'Number of items (1–12)', kind: 'number' }] },
  discoveries_quiz: {
    label: 'Discoveries & quiz',
    description: 'Latest articles alongside quiz entry points.',
    fields: [{ key: 'title', label: 'Title', kind: 'text', required: true }, { key: 'subtitle', label: 'Subtitle', kind: 'textarea' }, { key: 'articleLimit', label: 'Articles (1–12)', kind: 'number' }, { key: 'quizCta', label: 'Quiz link', kind: 'link' }],
  },
  about: { label: 'About', description: 'Text with optional image and link.', fields: [{ key: 'title', label: 'Title', kind: 'text', required: true }, { key: 'bodyMd', label: 'Body', kind: 'markdown' }, { key: 'cta', label: 'Button', kind: 'link' }, { key: 'mediaId', label: 'Image', kind: 'media' }] },
  rich_text: { label: 'Rich text', description: 'Long-form markdown content.', fields: [{ key: 'title', label: 'Title', kind: 'text' }, { key: 'bodyMd', label: 'Body', kind: 'markdown', required: true }] },
  cta: { label: 'Call to action', description: 'Highlighted banner with a button.', fields: [{ key: 'title', label: 'Title', kind: 'text', required: true }, { key: 'bodyMd', label: 'Text', kind: 'markdown' }, { key: 'button', label: 'Button', kind: 'link', required: true }] },
  stats: { label: 'Statistics', description: 'Up to 8 figures with labels.', fields: [{ key: 'title', label: 'Title', kind: 'text' }, { key: 'items', label: 'Items', kind: 'list', item: [{ key: 'label', label: 'Label', kind: 'text' }, { key: 'value', label: 'Value', kind: 'text' }] }] },
  faq: { label: 'FAQ', description: 'Expandable questions and answers.', fields: [{ key: 'title', label: 'Title', kind: 'text' }, { key: 'items', label: 'Questions', kind: 'list', item: [{ key: 'question', label: 'Question', kind: 'text' }, { key: 'answerMd', label: 'Answer', kind: 'textarea' }] }] },
  contact_info: { label: 'Contact details', description: 'Email, address and text.', fields: [{ key: 'title', label: 'Title', kind: 'text' }, { key: 'bodyMd', label: 'Text', kind: 'markdown' }, { key: 'email', label: 'Email', kind: 'email' }, { key: 'address', label: 'Address', kind: 'text' }] },
};

type Obj = Record<string, unknown>;

/** Drops empty values so optional block fields validate cleanly on the API. */
export function cleanContent(key: string, content: Obj): Obj {
  const def = SECTION_DEFS[key];
  const out: Obj = {};
  for (const f of def?.fields ?? []) {
    const v = content[f.key];
    if (v === undefined || v === null || v === '') continue;
    if (f.kind === 'number') {
      const n = Number(v);
      if (Number.isFinite(n) && n > 0) out[f.key] = Math.round(n);
    } else if (f.kind === 'link') {
      const l = v as { label?: string; href?: string };
      if (l.label?.trim() && l.href?.trim()) out[f.key] = { label: l.label.trim(), href: l.href.trim() };
    } else if (f.kind === 'list') {
      const items = (v as Obj[]).filter((it) => Object.values(it).some((x) => String(x ?? '').trim()));
      out[f.key] = items;
    } else out[f.key] = typeof v === 'string' ? v.trim() : v;
  }
  return out;
}

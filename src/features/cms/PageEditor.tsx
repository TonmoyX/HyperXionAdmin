'use client';
import { useQuery } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { api, SITE_URL } from '@/lib/api';
import { useAction } from '@/lib/mutations';
import { useUnsavedChanges } from '@/lib/hooks';
import type { ContentStatus } from '@/lib/types';
import { Card, ErrorState, Field, Input, LoadingRows, PageHeader, Select, Textarea } from '@/components/ui';
import { PublishBar } from '@/components/PublishBar';
import { cleanContent } from './sections';
import { SectionsEditor, type EditableSection } from './SectionsEditor';

interface Page {
  id: string;
  slug: string;
  title: string;
  pageType: string;
  status: ContentStatus;
  publishedAt: string | null;
  seoTitle: string | null;
  seoDescription: string | null;
  sections: { id: string; sectionKey: string; contentJson: Record<string, unknown>; isEnabled: boolean }[];
}

const PUBLIC_PATH: Record<string, string> = { home: '/', about: '/about', explore: '/explore', contact: '/contact', privacy: '/privacy', terms: '/terms', 'black-holes': '/black-holes', stars: '/stars', galaxies: '/galaxies', comets: '/comets', spacecraft: '/spacecraft', 'rocket-science': '/rocket-science', 'solar-system': '/solar-system', missions: '/missions', articles: '/articles', quiz: '/quiz', discoveries: '/discoveries' };

export function PageEditor({ id, title, back }: { id: string; title?: string; back?: { href: string; label: string } }) {
  const key = ['pages', id];
  const { data, isLoading, isError, error, refetch } = useQuery({ queryKey: key, queryFn: () => api.get<Page>(`/admin/pages/${id}`) });
  const [meta, setMeta] = useState({ title: '', slug: '', pageType: 'standard', seoTitle: '', seoDescription: '' });
  const [sections, setSections] = useState<EditableSection[]>([]);
  const [dirty, setDirty] = useState(false);
  useUnsavedChanges(dirty);
  useEffect(() => {
    if (!data) return;
    setMeta({ title: data.title, slug: data.slug, pageType: data.pageType, seoTitle: data.seoTitle ?? '', seoDescription: data.seoDescription ?? '' });
    setSections(data.sections.map((s) => ({ uid: s.id, sectionKey: s.sectionKey, contentJson: s.contentJson, isEnabled: s.isEnabled })));
    setDirty(false);
  }, [data]);
  const inv = [key, ['pages'], ['dashboard']];
  const save = useAction(
    () =>
      api.patch(`/admin/pages/${id}`, {
        title: meta.title,
        slug: meta.slug,
        pageType: meta.pageType,
        seoTitle: meta.seoTitle || undefined,
        seoDescription: meta.seoDescription || undefined,
        sections: sections.map((s) => ({ sectionKey: s.sectionKey, contentJson: cleanContent(s.sectionKey, s.contentJson), isEnabled: s.isEnabled })),
      }),
    { success: 'Page saved.', invalidate: inv },
  );
  const status = useAction((action: 'publish' | 'unpublish' | 'archive') => api.post(`/admin/pages/${id}/${action}`), { success: 'Page status updated.', invalidate: inv });

  if (isError) return <ErrorState error={error} retry={refetch} />;
  if (isLoading || !data) return <LoadingRows rows={8} />;
  const isHome = data.pageType === 'home';
  const path = PUBLIC_PATH[data.slug] ?? `/p/${data.slug}`;

  return (
    <>
      <PageHeader title={title ?? data.title} description={`Public URL: ${path}`} back={back} />
      <PublishBar
        status={data.status}
        publishedAt={data.publishedAt}
        dirty={dirty}
        saving={save.isPending}
        busy={status.isPending}
        onSave={() => save.mutate(undefined)}
        onPublish={() => status.mutate('publish')}
        onUnpublish={isHome ? undefined : () => status.mutate('unpublish')}
        onArchive={isHome ? undefined : () => status.mutate('archive')}
        purge={isHome ? undefined : { entity: 'page', id, redirectTo: '/website/pages' }}
        previewHref={`${SITE_URL}${path}`}
      />
      <div className="grid gap-6 xl:grid-cols-[1fr_22rem]">
        <SectionsEditor
          sections={sections}
          onChange={(s) => {
            setSections(s);
            setDirty(true);
          }}
        />
        <div className="space-y-6">
          <Card title="Page settings">
            <div className="space-y-4">
              {(['title', 'slug'] as const).map((k) => (
                <Field key={k} label={k === 'title' ? 'Title' : 'Slug'} hint={k === 'slug' && isHome ? 'The homepage slug is fixed.' : undefined}>
                  <Input value={meta[k]} disabled={k === 'slug' && (isHome || data.slug in PUBLIC_PATH)} onChange={(e) => { setMeta({ ...meta, [k]: e.target.value }); setDirty(true); }} />
                </Field>
              ))}
              <Field label="Page type">
                <Select value={meta.pageType} disabled={isHome} onChange={(e) => { setMeta({ ...meta, pageType: e.target.value }); setDirty(true); }}>
                  <option value="standard">Standard</option>
                  <option value="landing">Landing</option>
                  <option value="legal">Legal</option>
                  {isHome && <option value="home">Home</option>}
                </Select>
              </Field>
            </div>
          </Card>
          <Card title="SEO">
            <div className="space-y-4">
              <Field label="SEO title" hint={`${meta.seoTitle.length} characters. Aim for 50–60, main keyword first.`}><Input maxLength={160} value={meta.seoTitle} onChange={(e) => { setMeta({ ...meta, seoTitle: e.target.value }); setDirty(true); }} /></Field>
              <Field label="SEO description" hint={`${meta.seoDescription.length} characters. Aim for 120–160; Google cuts off anything longer.`}><Textarea rows={3} maxLength={320} className="font-sans" value={meta.seoDescription} onChange={(e) => { setMeta({ ...meta, seoDescription: e.target.value }); setDirty(true); }} /></Field>
            </div>
          </Card>
        </div>
      </div>
    </>
  );
}

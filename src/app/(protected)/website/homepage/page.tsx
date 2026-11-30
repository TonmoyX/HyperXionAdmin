'use client';
import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { EmptyState, ErrorState, LoadingRows } from '@/components/ui';
import { PageEditor } from '@/features/cms/PageEditor';

/** Homepage editor: the "home" CMS page, composed of structured, reorderable sections. */
export default function HomepageEditor() {
  const { data, isLoading, isError, error } = useQuery({ queryKey: ['pages', 'home-lookup'], queryFn: () => api.list<{ id: string; slug: string; pageType: string }>('/admin/pages?q=home&limit=50') });
  if (isError) return <ErrorState error={error} />;
  if (isLoading) return <LoadingRows rows={6} />;
  const home = data?.items.find((p) => p.pageType === 'home') ?? data?.items.find((p) => p.slug === 'home');
  if (!home) return <EmptyState title="Homepage not found" message="Create a page with slug “home” and type Home in the Pages Manager." />;
  return <PageEditor id={home.id} title="Homepage editor" />;
}

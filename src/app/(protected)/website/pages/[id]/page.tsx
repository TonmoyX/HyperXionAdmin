'use client';
import { use } from 'react';
import { PageEditor } from '@/features/cms/PageEditor';

export default function EditPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  return <PageEditor id={id} back={{ href: '/website/pages', label: 'Pages' }} />;
}

'use client';
/* eslint-disable @next/next/no-img-element */
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useRef, useState } from 'react';
import { api, errorMessage, qs } from '@/lib/api';
import type { MediaAsset } from '@/lib/types';
import { useDebounced } from '@/lib/hooks';
import { ACCEPT, uploadMedia } from '@/features/media';
import { Button, Field, Input, Spinner } from './ui';
import { useToast } from './toast';

/** Modal to pick an existing ready asset or upload a new one with attribution. */
export function MediaPicker({ open, onClose, onSelect, kind = 'image', title = 'Select media' }: { open: boolean; onClose: () => void; onSelect: (m: MediaAsset) => void; kind?: 'image' | 'video' | 'document' | 'audio'; title?: string }) {
  const [q, setQ] = useState('');
  const dq = useDebounced(q);
  const { data, isLoading } = useQuery({
    queryKey: ['media', 'picker', kind, dq],
    queryFn: () => api.list<MediaAsset>(`/admin/media${qs({ kind, status: 'ready', q: dq, limit: 48 })}`),
    enabled: open,
  });
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm" role="dialog" aria-modal="true" aria-label={title} onKeyDown={(e) => e.key === 'Escape' && onClose()}>
      <div className="flex max-h-[90vh] w-full max-w-4xl flex-col rounded-2xl border border-line bg-surface shadow-2xl">
        <header className="flex items-center justify-between border-b border-line/60 px-5 py-4">
          <h2 className="font-semibold text-fg">{title}</h2>
          <button type="button" onClick={onClose} className="text-muted hover:text-fg" aria-label="Close">
            ✕
          </button>
        </header>
        <div className="grid flex-1 gap-5 overflow-y-auto p-5 md:grid-cols-[1fr_18rem]">
          <div>
            <Input placeholder="Search filename, alt text, credit…" value={q} onChange={(e) => setQ(e.target.value)} autoFocus />
            {isLoading ? (
              <div className="py-10 text-center">
                <Spinner />
              </div>
            ) : data?.items.length ? (
              <ul className="mt-4 grid grid-cols-3 gap-3 sm:grid-cols-4">
                {data.items.map((m) => (
                  <li key={m.id}>
                    <button type="button"
                      onClick={() => {
                        onSelect(m);
                        onClose();
                      }}
                      className="group block w-full overflow-hidden rounded-lg border border-line/70 text-left hover:border-accent"
                    >
                      {m.kind === 'image' ? (
                        <img src={m.thumbnailUrl ?? m.url} alt={m.altText ?? ''} className="aspect-square w-full object-cover" />
                      ) : (
                        <div className="flex aspect-square items-center justify-center bg-elevated text-xs text-muted">{m.mimeType}</div>
                      )}
                      <span className="block truncate px-2 py-1 text-[11px] text-muted group-hover:text-fg">{m.originalFilename}</span>
                    </button>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-6 text-sm text-muted">No ready media found. Upload one →</p>
            )}
          </div>
          <Uploader
            onUploaded={(m) => {
              onSelect(m);
              onClose();
            }}
          />
        </div>
      </div>
    </div>
  );
}

export function Uploader({ onUploaded, compact = false }: { onUploaded?: (m: MediaAsset) => void; compact?: boolean }) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [meta, setMeta] = useState({ altText: '', credit: '', license: '', caption: '', sourceUrl: '' });
  const [stage, setStage] = useState<string | null>(null);
  const qc = useQueryClient();
  const toast = useToast();
  const submit = async () => {
    if (!file) return;
    try {
      const m = await uploadMedia(file, meta, setStage);
      toast.success('Media uploaded and processed.');
      await qc.invalidateQueries({ queryKey: ['media'] });
      setFile(null);
      setMeta({ altText: '', credit: '', license: '', caption: '', sourceUrl: '' });
      if (fileRef.current) fileRef.current.value = '';
      onUploaded?.(m);
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setStage(null);
    }
  };
  return (
    <div className={`space-y-3 rounded-xl border border-line/70 bg-bg/40 p-4 ${compact ? '' : 'self-start'}`}>
      <p className="text-sm font-medium text-fg">Upload new</p>
      <input ref={fileRef} type="file" accept={ACCEPT} onChange={(e) => setFile(e.target.files?.[0] ?? null)} className="block w-full text-xs text-muted file:mr-3 file:rounded-lg file:border-0 file:bg-elevated file:px-3 file:py-2 file:text-fg" />
      <p className="text-[11px] text-muted">JPEG, PNG, WebP, AVIF, GIF (≤20 MB), MP4/WebM, PDF (≤100 MB), MP3/OGG/M4A (≤30 MB), WAV (≤60 MB). Content is verified server-side.</p>
      <Field label="Alt text" hint="Describe the image for screen readers.">
        <Input value={meta.altText} onChange={(e) => setMeta({ ...meta, altText: e.target.value })} maxLength={300} />
      </Field>
      <Field label="Credit">
        <Input value={meta.credit} onChange={(e) => setMeta({ ...meta, credit: e.target.value })} placeholder="e.g. NASA/JPL-Caltech" maxLength={200} />
      </Field>
      <Field label="License">
        <Input value={meta.license} onChange={(e) => setMeta({ ...meta, license: e.target.value })} placeholder="e.g. Public domain" maxLength={120} />
      </Field>
      <Field label="Source URL">
        <Input type="url" value={meta.sourceUrl} onChange={(e) => setMeta({ ...meta, sourceUrl: e.target.value })} placeholder="https://" />
      </Field>
      <Button variant="primary" className="w-full" disabled={!file} loading={!!stage} onClick={submit}>
        {stage ?? 'Upload'}
      </Button>
    </div>
  );
}

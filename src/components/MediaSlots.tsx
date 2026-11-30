'use client';
/* eslint-disable @next/next/no-img-element */
import { useState } from 'react';
import type { MediaAsset, MediaLink } from '@/lib/types';
import { Button, Card } from './ui';
import { MediaPicker } from './MediaPicker';
import { useConfirm } from './confirm';

/** Cover / thumbnail / gallery manager for bodies and missions. */
export function MediaSlots({ links, onAttach, onDetach, busy }: { links: MediaLink[]; onAttach: (role: 'cover' | 'thumbnail' | 'gallery', m: MediaAsset) => void; onDetach: (link: MediaLink) => void; busy?: boolean }) {
  const [picker, setPicker] = useState<null | 'cover' | 'thumbnail' | 'gallery'>(null);
  const confirm = useConfirm();
  const cover = links.find((l) => l.role === 'cover');
  const thumb = links.find((l) => l.role === 'thumbnail');
  const gallery = links.filter((l) => l.role === 'gallery');
  const remove = async (l: MediaLink) => {
    if (await confirm({ title: 'Remove image from this item?', message: 'The file stays in the media library.', confirmLabel: 'Remove', danger: true })) onDetach(l);
  };
  const Slot = ({ role, link, label }: { role: 'cover' | 'thumbnail'; link?: MediaLink; label: string }) => (
    <div>
      <p className="mb-2 text-xs font-medium text-fg">{label}</p>
      <div className="overflow-hidden rounded-xl border border-dashed border-line">
        {link ? (
          <img src={link.mediaAsset.thumbnailUrl ?? link.mediaAsset.url} alt={link.altText ?? link.mediaAsset.altText ?? ''} className="aspect-video w-full object-cover" />
        ) : (
          <div className="flex aspect-video items-center justify-center text-xs text-muted">No {label.toLowerCase()}</div>
        )}
      </div>
      {link && <p className="mt-1 truncate text-[11px] text-muted">{link.mediaAsset.credit ? `Credit: ${link.mediaAsset.credit}` : 'No credit recorded'}{link.mediaAsset.license ? ` · ${link.mediaAsset.license}` : ''}</p>}
      <div className="mt-2 flex gap-2">
        <Button type="button" onClick={() => setPicker(role)} disabled={busy}>
          {link ? 'Replace' : 'Choose'}
        </Button>
        {link && (
          <Button type="button" variant="ghost" onClick={() => remove(link)} disabled={busy}>
            Remove
          </Button>
        )}
      </div>
    </div>
  );
  return (
    <Card title="Media" description="Cover, thumbnail and gallery. Alt text, credit and license come from the media library.">
      <div className="grid gap-5 sm:grid-cols-2">
        <Slot role="cover" link={cover} label="Cover image" />
        <Slot role="thumbnail" link={thumb} label="Thumbnail" />
      </div>
      <div className="mt-6">
        <div className="mb-2 flex items-center justify-between">
          <p className="text-xs font-medium text-fg">Gallery ({gallery.length})</p>
          <Button type="button" onClick={() => setPicker('gallery')} disabled={busy}>
            + Add image
          </Button>
        </div>
        {gallery.length ? (
          <ul className="grid grid-cols-3 gap-3 sm:grid-cols-5">
            {gallery.map((g) => (
              <li key={g.id} className="group relative overflow-hidden rounded-lg border border-line/70">
                <img src={g.mediaAsset.thumbnailUrl ?? g.mediaAsset.url} alt={g.mediaAsset.altText ?? ''} className="aspect-square w-full object-cover" />
                <button type="button" onClick={() => remove(g)} className="absolute right-1 top-1 rounded bg-black/70 px-1.5 text-xs text-white opacity-0 group-hover:opacity-100" aria-label="Remove from gallery">
                  ✕
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-xs text-muted">No gallery images.</p>
        )}
      </div>
      <MediaPicker open={!!picker} onClose={() => setPicker(null)} onSelect={(m) => picker && onAttach(picker, m)} title={`Select ${picker ?? ''} image`} />
    </Card>
  );
}

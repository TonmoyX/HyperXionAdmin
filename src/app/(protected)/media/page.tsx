'use client';
/* eslint-disable @next/next/no-img-element */
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { api, qs } from '@/lib/api';
import { useDebounced } from '@/lib/hooks';
import { useAction } from '@/lib/mutations';
import { fmtBytes, fmtDate } from '@/lib/format';
import type { MediaAsset } from '@/lib/types';
import { Badge, Button, Card, EmptyState, ErrorState, Field, Input, LoadingRows, PageHeader, Pager, Select, Toolbar } from '@/components/ui';
import { Uploader } from '@/components/MediaPicker';
import { useConfirm } from '@/components/confirm';
import { useCan } from '@/lib/session';
import { useToast } from '@/components/toast';

type Detail = MediaAsset & {
  usage: {
    celestialBodies: { id: string; name: string; role: string }[];
    missions: { id: string; title: string; role: string }[];
    spacecraft: { id: string; name: string; role: string }[];
    articles: { id: string; title: string }[];
    quizzes: { id: string; title: string }[];
    pages: { id: string; title: string }[];
    settings: string[];
    documents: { id: string; title: string; role: string }[];
  };
  inUse: boolean;
  uploader: { displayName: string } | null;
};

const STATUS_TONE = { ready: 'success', processing: 'info', pending: 'neutral', failed: 'danger', archived: 'warning' } as const;

export default function MediaLibraryPage() {
  const [q, setQ] = useState('');
  const [kind, setKind] = useState('');
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<string | null>(null);
  const dq = useDebounced(q);
  const list = useQuery({ queryKey: ['media', { dq, kind, status, page }], queryFn: () => api.list<MediaAsset>(`/admin/media${qs({ q: dq, kind, status, page, limit: 30 })}`) });

  return (
    <>
      <PageHeader title="Media library" description="Images, videos and documents with attribution and licensing. Files are validated and optimized on upload." />
      <div className="grid gap-6 xl:grid-cols-[1fr_20rem]">
        <div>
          <Toolbar>
            <Input placeholder="Search filename, alt text, credit…" value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} className="max-w-xs" />
            <Select value={kind} onChange={(e) => { setKind(e.target.value); setPage(1); }} className="w-36" aria-label="Kind">
              <option value="">All kinds</option>
              <option value="image">Images</option>
              <option value="video">Videos</option>
              <option value="document">Documents</option>
              <option value="audio">Audio</option>
            </Select>
            <Select value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }} className="w-40" aria-label="Status">
              <option value="">Active</option>
              <option value="ready">Ready</option>
              <option value="processing">Processing</option>
              <option value="failed">Failed</option>
              <option value="archived">Archived</option>
            </Select>
          </Toolbar>
          {list.isError ? (
            <ErrorState error={list.error} retry={list.refetch} />
          ) : list.isLoading ? (
            <LoadingRows />
          ) : !list.data?.items.length ? (
            <EmptyState title="No media yet" message="Upload images with credit and license information to use them across the site." />
          ) : (
            <>
              <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 2xl:grid-cols-5">
                {list.data.items.map((m) => (
                  <li key={m.id}>
                    <button type="button" onClick={() => setSelected(m.id)} className={`group block w-full overflow-hidden rounded-xl border text-left transition ${selected === m.id ? 'border-accent' : 'border-line/70 hover:border-accent/50'}`}>
                      {m.kind === 'image' && (m.thumbnailUrl || m.status === 'ready') ? (
                        <img src={m.thumbnailUrl ?? m.url} alt={m.altText ?? ''} className="aspect-square w-full object-cover" loading="lazy" />
                      ) : (
                        <div className="flex aspect-square items-center justify-center bg-elevated text-xs text-muted">{m.kind === 'image' ? m.status : m.mimeType}</div>
                      )}
                      <div className="flex items-center justify-between gap-2 px-2.5 py-2">
                        <span className="truncate text-xs text-fg">{m.originalFilename}</span>
                        <Badge tone={STATUS_TONE[m.status]}>{m.status}</Badge>
                      </div>
                    </button>
                  </li>
                ))}
              </ul>
              <Pager page={list.data.meta.page} totalPages={list.data.meta.totalPages} total={list.data.meta.total} onPage={setPage} />
            </>
          )}
        </div>
        <div className="space-y-6">
          {selected ? <MediaDetail id={selected} onClose={() => setSelected(null)} /> : <Uploader onUploaded={(m) => setSelected(m.id)} />}
        </div>
      </div>
    </>
  );
}

function MediaDetail({ id, onClose }: { id: string; onClose: () => void }) {
  const confirm = useConfirm();
  const { data } = useQuery({ queryKey: ['media', id], queryFn: () => api.get<Detail>(`/admin/media/${id}`) });
  const form = useForm({ defaultValues: { altText: '', caption: '', credit: '', license: '', sourceUrl: '' } });
  useEffect(() => {
    if (data) form.reset({ altText: data.altText ?? '', caption: data.caption ?? '', credit: data.credit ?? '', license: data.license ?? '', sourceUrl: data.sourceUrl ?? '' });
  }, [data, form]);
  const save = useAction((v: Record<string, string>) => api.patch(`/admin/media/${id}`, Object.fromEntries(Object.entries(v).map(([k, val]) => [k, val || undefined]))), { success: 'Attribution saved.', invalidate: [['media']] });
  const archive = useAction(() => api.del(`/admin/media/${id}`), { success: 'Media archived.', invalidate: [['media']], onSuccess: onClose });
  const canDelete = useCan('media.delete');
  const toast = useToast();
  const destroy = useAction(() => api.del<{ objectsDeleted: number; objectsFailed: string[]; provider: string }>(`/admin/media/${id}/permanent`), {
    invalidate: [['media']],
    onSuccess: (r) => {
      if (r.objectsFailed.length) toast.error(`Deleted from the database, but ${r.objectsFailed.length} file(s) could not be removed from ${r.provider} storage. See the audit log.`);
      else toast.success(`Permanently deleted (${r.objectsDeleted} file${r.objectsDeleted === 1 ? '' : 's'} removed from ${r.provider} storage).`);
      onClose();
    },
  });
  if (!data) return <LoadingRows rows={4} />;
  const u = data.usage;
  const inUse = u.celestialBodies.length + u.missions.length + u.spacecraft.length + u.articles.length + u.quizzes.length + u.pages.length + u.settings.length + u.documents.length;
  return (
    <Card title="Details" actions={<button type="button" onClick={onClose} className="text-xs text-muted hover:text-fg">Close ✕</button>}>
      {data.kind === 'audio' && data.status === 'ready' && <audio controls preload="none" src={data.url} className="mb-4 w-full" />}
      {data.kind === 'image' && data.status === 'ready' && <img src={data.thumbnailUrl ?? data.url} alt={data.altText ?? ''} className="mb-4 w-full rounded-lg" />}
      <dl className="mb-4 grid grid-cols-2 gap-2 text-xs">
        <dt className="text-muted">File</dt>
        <dd className="truncate text-fg">{data.originalFilename}</dd>
        <dt className="text-muted">Type</dt>
        <dd className="text-fg">{data.mimeType}</dd>
        <dt className="text-muted">Size</dt>
        <dd className="text-fg">{fmtBytes(data.byteSize)}</dd>
        {data.width && (
          <>
            <dt className="text-muted">Dimensions</dt>
            <dd className="text-fg">{data.width}×{data.height}</dd>
          </>
        )}
        <dt className="text-muted">Uploaded</dt>
        <dd className="text-fg">{fmtDate(data.createdAt)}</dd>
      </dl>
      {data.failureReason && <p className="mb-4 rounded-lg bg-red-500/10 p-2 text-xs text-red-200">{data.failureReason}</p>}
      <form onSubmit={form.handleSubmit((v) => save.mutate(v))} className="space-y-3">
        <Field label="Alt text"><Input {...form.register('altText')} maxLength={300} /></Field>
        <Field label="Caption"><Input {...form.register('caption')} maxLength={500} /></Field>
        <Field label="Credit"><Input {...form.register('credit')} maxLength={200} /></Field>
        <Field label="License"><Input {...form.register('license')} maxLength={120} /></Field>
        <Field label="Source URL"><Input type="url" {...form.register('sourceUrl')} /></Field>
        <div className="flex gap-2">
          <Button type="submit" variant="primary" loading={save.isPending} disabled={!form.formState.isDirty}>Save</Button>
          <a href={data.url} target="_blank" rel="noopener noreferrer" className="rounded-lg px-3 py-2 text-sm text-muted hover:text-fg">Open original ↗</a>
        </div>
      </form>
      <div className="mt-5 border-t border-line/60 pt-4 text-xs">
        <p className="font-medium text-fg">Used in ({inUse})</p>
        <ul className="mt-2 space-y-1 text-muted">
          {data.usage.celestialBodies.map((b) => <li key={b.id + b.role}><Link className="hover:text-fg" href={`/celestial-bodies/${b.id}`}>{b.name}</Link> · {b.role}</li>)}
          {data.usage.missions.map((m) => <li key={m.id + m.role}><Link className="hover:text-fg" href={`/missions/${m.id}`}>{m.title}</Link> · {m.role}</li>)}
          {u.spacecraft.map((c) => <li key={c.id + c.role}><Link className="hover:text-fg" href={`/spacecraft/${c.id}`}>{c.name}</Link> · {c.role}</li>)}
          {u.articles.map((a) => <li key={a.id}><Link className="hover:text-fg" href={`/articles/${a.id}`}>{a.title}</Link> · cover</li>)}
          {u.quizzes.map((q) => <li key={q.id}><Link className="hover:text-fg" href={`/quizzes/${q.id}`}>{q.title}</Link> · quiz</li>)}
          {u.pages.map((p) => <li key={p.id}><Link className="hover:text-fg" href={`/website/pages/${p.id}`}>{p.title}</Link> · page section</li>)}
          {u.settings.map((k) => <li key={k}><Link className="hover:text-fg" href="/settings">{k}</Link> · setting</li>)}
          {u.documents.map((d) => <li key={d.id + d.role}><Link className="hover:text-fg" href={`/documents/${d.id}`}>{d.title}</Link> · {d.role}</li>)}
          {!inUse && <li>Not used anywhere.</li>}
        </ul>
      </div>
      {data.status !== 'archived' && (
        <Button
          variant="danger"
          className="mt-5 w-full"
          loading={archive.isPending}
          onClick={async () => (await confirm({ title: 'Archive this media?', message: inUse ? `It is used in ${inUse} place(s); existing uses keep working but it can no longer be attached.` : 'It will be hidden from the library. The file is retained.', confirmLabel: 'Archive', danger: true })) && archive.mutate(undefined)}
        >
          Archive media
        </Button>
      )}
      {canDelete && (
        <div className="mt-5 rounded-xl border border-red-500/30 bg-red-500/5 p-4">
          <p className="text-sm font-medium text-red-200">Delete permanently</p>
          <p className="mt-1 text-xs text-red-200/70">
            Removes the database record and every stored file (original and renditions) from {data.provider === 's3' ? 'object storage (S3 / Cloudflare R2)' : 'local storage'}. This cannot be undone.
          </p>
          {inUse > 0 && <p className="mt-2 text-xs text-amber-200">Remove it from the {inUse} place(s) listed above first.</p>}
          <Button
            variant="danger"
            className="mt-3 w-full"
            disabled={inUse > 0}
            loading={destroy.isPending}
            onClick={async () =>
              (await confirm({
                title: `Delete “${data.originalFilename}” permanently?`,
                message: 'The file and all its optimized versions will be erased from storage and the database. An audit record is kept. This cannot be undone.',
                confirmLabel: 'Delete permanently',
                danger: true,
                requireText: 'DELETE',
              })) && destroy.mutate(undefined)
            }
          >
            Delete permanently
          </Button>
        </div>
      )}
    </Card>
  );
}

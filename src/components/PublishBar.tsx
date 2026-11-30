'use client';
import { useState } from 'react';
import type { ContentStatus } from '@/lib/types';
import { fmtDate } from '@/lib/format';
import { Button, StatusBadge } from './ui';
import { useConfirm } from './confirm';
import { PurgeButton, type PurgeEntity } from './PurgeButton';

/** Save draft / preview / publish / unpublish / archive controls shared by every editor. */
export function PublishBar({
  status,
  publishedAt,
  dirty,
  saving,
  onSave,
  onPublish,
  onUnpublish,
  onArchive,
  previewHref,
  canPublish = true,
  busy,
  purge,
}: {
  status: ContentStatus;
  publishedAt?: string | null;
  dirty: boolean;
  saving: boolean;
  onSave: () => void;
  onPublish?: (publishAt?: string) => void;
  onUnpublish?: () => void;
  onArchive?: () => void;
  previewHref?: string | null;
  canPublish?: boolean;
  busy?: boolean;
  /** Shows “Delete permanently” (database + storage). */
  purge?: { entity: PurgeEntity; id: string; redirectTo: string };
}) {
  const confirm = useConfirm();
  const [schedule, setSchedule] = useState(false);
  const [at, setAt] = useState('');
  return (
    <div className="sticky top-16 z-20 -mx-5 mb-6 flex flex-wrap items-center gap-3 border-b border-line/60 bg-bg/90 px-5 py-3 backdrop-blur lg:-mx-8 lg:px-8">
      <StatusBadge status={status} publishedAt={publishedAt} />
      {publishedAt && <span className="text-xs text-muted">{new Date(publishedAt) > new Date() ? 'Goes live' : 'Published'} {fmtDate(publishedAt, true)}</span>}
      {dirty && <span className="text-xs text-amber-300">● Unsaved changes</span>}
      <div className="ml-auto flex flex-wrap items-center gap-2">
        {previewHref && status === 'published' && (
          <a href={previewHref} target="_blank" rel="noopener noreferrer" className="rounded-lg px-3 py-2 text-sm text-muted hover:bg-elevated hover:text-fg">
            View live ↗
          </a>
        )}
        <Button type="button" onClick={onSave} loading={saving} disabled={!dirty}>
          {status === 'published' ? 'Save changes' : 'Save draft'}
        </Button>
        {onArchive && status !== 'archived' && (
          <Button
            type="button"
            variant="ghost"
            disabled={busy}
            onClick={async () => (await confirm({ title: 'Archive this item?', message: 'It will be removed from the public website but kept for history and recovery.', confirmLabel: 'Archive', danger: true })) && onArchive()}
          >
            Archive
          </Button>
        )}
        {purge && <PurgeButton entity={purge.entity} id={purge.id} redirectTo={purge.redirectTo} />}
        {onUnpublish && status === 'published' && (
          <Button type="button" variant="danger" disabled={busy} onClick={async () => (await confirm({ title: 'Unpublish?', message: 'The public page will disappear and return to draft.', confirmLabel: 'Unpublish', danger: true })) && onUnpublish()}>
            Unpublish
          </Button>
        )}
        {onPublish && canPublish && status !== 'published' && (
          <>
            {schedule ? (
              <span className="flex items-center gap-2">
                <input type="datetime-local" value={at} onChange={(e) => setAt(e.target.value)} className="input w-auto py-1.5" aria-label="Publish at" />
                <Button type="button" variant="success" disabled={!at || dirty || busy} onClick={() => onPublish(new Date(at).toISOString())}>
                  Schedule
                </Button>
                <Button type="button" variant="ghost" onClick={() => setSchedule(false)}>
                  ✕
                </Button>
              </span>
            ) : (
              <>
                <Button type="button" variant="ghost" onClick={() => setSchedule(true)} disabled={dirty}>
                  Schedule…
                </Button>
                <Button type="button" variant="success" disabled={dirty || busy} title={dirty ? 'Save your changes first' : undefined} onClick={() => onPublish()}>
                  Publish
                </Button>
              </>
            )}
          </>
        )}
      </div>
    </div>
  );
}

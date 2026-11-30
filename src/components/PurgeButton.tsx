'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useQueryClient } from '@tanstack/react-query';
import { api, errorMessage } from '@/lib/api';
import { Button } from './ui';
import { useConfirm } from './confirm';
import { useToast } from './toast';

export type PurgeEntity = 'celestial-body' | 'mission' | 'mission-update' | 'spacecraft' | 'document' | 'quiz' | 'quiz-category' | 'article' | 'page';

interface Preview {
  label: string;
  related: Record<string, number>;
  media: { total: number; onlyUsedHere: number };
}

const RELATED_LABELS: Record<string, string> = {
  updates: 'mission updates',
  roadmapItems: 'roadmap items',
  milestones: 'milestones',
  mediaLinks: 'media links',
  spacecraftDetached: 'spacecraft will be unlinked (kept)',
  childBodiesDetached: 'moons/child bodies will be unlinked (kept)',
  questions: 'questions',
  answerOptions: 'answer options',
  attempts: 'quiz attempts / results',
  quizzesUncategorised: 'quizzes will become uncategorised (kept)',
  sections: 'page sections',
};

/**
 * "Delete permanently" — removes the record, everything that belongs to it, and media files only it
 * uses, from the database and from storage (local disk / Cloudflare R2). Cannot be undone.
 */
export function PurgeButton({ entity, id, redirectTo, onDeleted, compact = false, label = 'Delete permanently' }: { entity: PurgeEntity; id: string; redirectTo?: string; onDeleted?: () => void; compact?: boolean; label?: string }) {
  const confirm = useConfirm();
  const toast = useToast();
  const router = useRouter();
  const qc = useQueryClient();
  const [busy, setBusy] = useState(false);

  const run = async () => {
    setBusy(true);
    try {
      const p = await api.get<Preview>(`/admin/purge/${entity}/${id}`);
      const lines = Object.entries(p.related)
        .filter(([, n]) => n > 0)
        .map(([k, n]) => `• ${n} ${RELATED_LABELS[k] ?? k}`);
      if (p.media.onlyUsedHere) lines.push(`• ${p.media.onlyUsedHere} image/file(s) used only here — deleted from storage too`);
      if (p.media.total > p.media.onlyUsedHere) lines.push(`• ${p.media.total - p.media.onlyUsedHere} image/file(s) used elsewhere — kept`);
      const ok = await confirm({
        title: `Delete “${p.label}” permanently?`,
        message: `This removes it from the database and storage. It cannot be undone.${lines.length ? `\n\nAlso removed:\n${lines.join('\n')}` : ''}`,
        confirmLabel: 'Delete permanently',
        danger: true,
        requireText: 'DELETE',
      });
      if (!ok) return;
      const r = await api.del<{ mediaDeleted: number; mediaKept: unknown[] }>(`/admin/purge/${entity}/${id}`);
      toast.success(`“${p.label}” deleted permanently${r.mediaDeleted ? ` with ${r.mediaDeleted} file(s)` : ''}.`);
      await qc.invalidateQueries();
      onDeleted?.();
      if (redirectTo) router.push(redirectTo);
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Button type="button" variant="ghost" className={compact ? 'px-2.5 py-1 text-xs text-red-300 hover:text-red-200' : 'text-red-300 hover:text-red-200'} loading={busy} onClick={run}>
      {label}
    </Button>
  );
}

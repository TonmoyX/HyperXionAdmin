'use client';
import { api } from '@/lib/api';
import type { MediaAsset } from '@/lib/types';

export const ACCEPT = 'image/jpeg,image/png,image/webp,image/avif,image/gif,video/mp4,video/webm,application/pdf,audio/mpeg,audio/ogg,audio/mp4,audio/x-m4a,audio/wav';

/**
 * Secure upload flow (blueprint §08):
 * 1-3 request a short-lived pre-signed URL (metadata only, no credentials in the browser),
 * 4 upload directly to storage, 5 ask the backend to verify, 6 wait for processing.
 */
export async function uploadMedia(file: File, meta: { altText?: string; credit?: string; license?: string; caption?: string; sourceUrl?: string; intendedUse?: string }, onStage?: (s: string) => void): Promise<MediaAsset> {
  onStage?.('Requesting upload…');
  const { mediaId, upload } = await api.post<{ mediaId: string; upload: { url: string; method: 'PUT'; headers: Record<string, string> } }>('/admin/media/upload-url', {
    filename: file.name,
    mimeType: file.type,
    byteSize: file.size,
    ...Object.fromEntries(Object.entries(meta).filter(([, v]) => v)),
  });
  onStage?.('Uploading…');
  const put = await fetch(upload.url, { method: upload.method, headers: upload.headers, body: file, credentials: 'omit' });
  if (!put.ok) throw new Error(`Upload failed (${put.status}).`);
  onStage?.('Verifying…');
  await api.post(`/admin/media/${mediaId}/complete`);
  onStage?.('Processing…');
  for (let i = 0; i < 60; i++) {
    const m = await api.get<MediaAsset>(`/admin/media/${mediaId}`);
    if (m.status === 'ready') return m;
    if (m.status === 'failed') throw new Error(m.failureReason ?? 'Processing failed.');
    await new Promise((r) => setTimeout(r, 700));
  }
  throw new Error('Processing is taking longer than expected. Check the media library shortly.');
}

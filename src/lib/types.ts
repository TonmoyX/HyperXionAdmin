export type ContentStatus = 'draft' | 'published' | 'archived';
export type MissionStatus = 'planned' | 'in_progress' | 'on_hold' | 'completed' | 'cancelled';
export type RoadmapStatus = 'planned' | 'in_progress' | 'completed' | 'on_hold';

export interface SessionInfo {
  user: { id: string; email: string; displayName: string; mfaEnabled: boolean; roles: string[]; permissions: string[] };
  session: { expiresAt: string; mfaVerified: boolean };
  mfaRequired: boolean;
  mfaSetupRequired: boolean;
  csrfToken: string;
}

export interface MediaAsset {
  id: string;
  kind: 'image' | 'video' | 'document' | 'audio';
  status: 'pending' | 'processing' | 'ready' | 'failed' | 'archived';
  originalFilename: string;
  mimeType: string;
  byteSize: number;
  width: number | null;
  height: number | null;
  altText: string | null;
  caption: string | null;
  credit: string | null;
  license: string | null;
  sourceUrl: string | null;
  failureReason: string | null;
  provider: string;
  url: string;
  thumbnailUrl: string | null;
  createdAt: string;
}

export interface MediaLink {
  id: string;
  role: 'cover' | 'thumbnail' | 'gallery';
  sortOrder: number;
  caption: string | null;
  altText?: string | null;
  credit?: string | null;
  mediaAsset: MediaAsset;
}

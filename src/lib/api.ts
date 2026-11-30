/**
 * Admin API client. Calls go to same-origin /api/v1 (session cookie is HttpOnly + SameSite=Strict).
 * Every write carries the X-CSRF-Token obtained from /auth/session.
 */
export class ApiError extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string,
    public details: unknown[] = [],
  ) {
    super(message);
  }
}

export interface ListMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}
export interface Paged<T> {
  items: T[];
  meta: ListMeta & Record<string, unknown>;
}

let csrfToken: string | null = null;
export const setCsrfToken = (t: string | null) => {
  csrfToken = t;
};

type Handler = (e: ApiError) => void;
let onAuthError: Handler | null = null;
export const setAuthErrorHandler = (h: Handler | null) => {
  onAuthError = h;
};

async function raw(path: string, init: RequestInit = {}) {
  const method = (init.method ?? 'GET').toUpperCase();
  const headers: Record<string, string> = { accept: 'application/json', ...(init.headers as Record<string, string>) };
  if (init.body && !(init.body instanceof Blob)) headers['content-type'] = 'application/json';
  if (method !== 'GET' && csrfToken) headers['x-csrf-token'] = csrfToken;
  const res = await fetch(`/api/v1${path}`, { ...init, method, headers, credentials: 'same-origin', cache: 'no-store' });
  const body = await res.json().catch(() => null);
  if (!res.ok) {
    const err = new ApiError(res.status, body?.error?.code ?? 'ERROR', body?.error?.message ?? res.statusText, body?.error?.details ?? []);
    if ((res.status === 401 || err.code === 'MFA_REQUIRED' || err.code === 'MFA_SETUP_REQUIRED') && !path.startsWith('/auth/')) onAuthError?.(err);
    throw err;
  }
  return body as { data: unknown; meta: ListMeta & Record<string, unknown> };
}

export const api = {
  get: async <T>(path: string) => (await raw(path)).data as T,
  list: async <T>(path: string): Promise<Paged<T>> => {
    const r = await raw(path);
    return { items: r.data as T[], meta: r.meta };
  },
  post: async <T>(path: string, body?: unknown) => (await raw(path, { method: 'POST', body: body === undefined ? undefined : JSON.stringify(body) })).data as T,
  patch: async <T>(path: string, body: unknown) => (await raw(path, { method: 'PATCH', body: JSON.stringify(body) })).data as T,
  del: async <T>(path: string) => (await raw(path, { method: 'DELETE' })).data as T,
};

export function qs(params: Record<string, string | number | boolean | undefined | null>) {
  const u = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) if (v !== undefined && v !== null && v !== '') u.set(k, String(v));
  const s = u.toString();
  return s ? `?${s}` : '';
}

export function errorMessage(e: unknown): string {
  if (e instanceof ApiError) {
    const details = (e.details ?? []).filter((d) => typeof d === 'string') as string[];
    return details.length ? `${e.message} ${details.slice(0, 4).join(' · ')}` : e.message;
  }
  return e instanceof Error ? e.message : 'Something went wrong.';
}

/** Removes empty strings so optional fields are not sent as "" (API treats undefined as "unchanged"). */
export function clean<T extends Record<string, unknown>>(obj: T, nullable: string[] = []): Partial<T> {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(obj)) {
    if (v === '' || (typeof v === 'number' && Number.isNaN(v))) {
      if (nullable.includes(k)) out[k] = null;
      continue;
    }
    out[k] = v;
  }
  return out as Partial<T>;
}

export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000').replace(/\/$/, '');

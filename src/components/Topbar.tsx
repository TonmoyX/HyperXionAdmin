'use client';
import { useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { api, setCsrfToken, SITE_URL } from '@/lib/api';
import { useSession } from '@/lib/session';
import { useToast } from './toast';

export function Topbar() {
  const { user } = useSession();
  const router = useRouter();
  const qc = useQueryClient();
  const toast = useToast();
  const logout = async () => {
    try {
      await api.post('/auth/logout');
    } catch {
      /* session may already be gone */
    }
    setCsrfToken(null);
    qc.clear();
    toast.info('Signed out.');
    router.replace('/login');
  };
  return (
    <header className="sticky top-0 z-30 flex h-16 items-center justify-end gap-3 border-b border-line/60 bg-bg/80 px-5 backdrop-blur lg:px-8">
      <a href={SITE_URL} target="_blank" rel="noopener noreferrer" className="rounded-lg px-3 py-1.5 text-sm text-muted hover:bg-elevated hover:text-fg">
        View website ↗
      </a>
      {!user.mfaEnabled && (
        <a href="/admin/settings/security" className="hidden rounded-full bg-amber-400/10 px-3 py-1 text-xs text-amber-300 ring-1 ring-amber-400/30 sm:inline">
          MFA not enabled
        </a>
      )}
      <div className="flex items-center gap-3 border-l border-line/60 pl-3">
        <div className="hidden text-right sm:block">
          <p className="text-sm font-medium text-fg">{user.displayName}</p>
          <p className="text-xs text-muted">{user.email}</p>
        </div>
        <span className="flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-sky-400 to-indigo-500 text-sm font-semibold text-bg">{user.displayName.slice(0, 1)}</span>
        <button type="button" onClick={logout} className="rounded-lg border border-line px-3 py-1.5 text-sm text-fg hover:border-accent/50">
          Sign out
        </button>
      </div>
    </header>
  );
}

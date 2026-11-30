'use client';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { createContext, useContext, useEffect, type ReactNode } from 'react';
import { api, setAuthErrorHandler, setCsrfToken } from './api';
import type { SessionInfo } from './types';

const Ctx = createContext<SessionInfo | null>(null);

export function useSessionQuery() {
  return useQuery({
    queryKey: ['session'],
    queryFn: async () => {
      const s = await api.get<SessionInfo>('/auth/session');
      setCsrfToken(s.csrfToken);
      return s;
    },
    retry: false,
    staleTime: 60_000,
  });
}

/** Guards protected pages: redirects to login / MFA when the server says so. */
export function SessionGate({ children, fallback }: { children: ReactNode; fallback: ReactNode }) {
  const router = useRouter();
  const qc = useQueryClient();
  const { data, isLoading, isError } = useSessionQuery();

  useEffect(() => {
    setAuthErrorHandler((e) => {
      qc.removeQueries();
      router.replace(e.code === 'MFA_REQUIRED' || e.code === 'MFA_SETUP_REQUIRED' ? '/login?step=mfa' : '/login?expired=1');
    });
    return () => setAuthErrorHandler(null);
  }, [qc, router]);

  useEffect(() => {
    if (isError) router.replace('/login');
    else if (data && (data.mfaRequired || data.mfaSetupRequired)) router.replace('/login?step=mfa');
  }, [isError, data, router]);

  if (isLoading || !data || data.mfaRequired || data.mfaSetupRequired) return <>{fallback}</>;
  return <Ctx.Provider value={data}>{children}</Ctx.Provider>;
}

export function useSession(): SessionInfo {
  const s = useContext(Ctx);
  if (!s) throw new Error('useSession must be used inside SessionGate');
  return s;
}

export function useCan(permission: string): boolean {
  return useSession().user.permissions.includes(permission);
}

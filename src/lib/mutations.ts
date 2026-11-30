'use client';
import { useMutation, useQueryClient, type QueryKey } from '@tanstack/react-query';
import { errorMessage } from './api';
import { useToast } from '@/components/toast';

/** Mutation with toast feedback and query invalidation. */
export function useAction<TVars, TData = unknown>(fn: (v: TVars) => Promise<TData>, opts: { success?: string | ((d: TData) => string); invalidate?: QueryKey[]; onSuccess?: (d: TData) => void } = {}) {
  const qc = useQueryClient();
  const toast = useToast();
  return useMutation({
    mutationFn: fn,
    onSuccess: async (d) => {
      for (const k of opts.invalidate ?? []) await qc.invalidateQueries({ queryKey: k });
      if (opts.success) toast.success(typeof opts.success === 'function' ? opts.success(d) : opts.success);
      opts.onSuccess?.(d);
    },
    onError: (e) => toast.error(errorMessage(e)),
  });
}

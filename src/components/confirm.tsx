'use client';
import { createContext, useCallback, useContext, useRef, useState, type ReactNode } from 'react';

interface Opts {
  title: string;
  message?: string;
  confirmLabel?: string;
  danger?: boolean;
  /** When set, the user must type this exact text before confirming (for irreversible actions). */
  requireText?: string;
}
const Ctx = createContext<(o: Opts) => Promise<boolean>>(async () => false);

/** Accessible confirmation dialog for destructive operations. */
export function ConfirmProvider({ children }: { children: ReactNode }) {
  const [opts, setOpts] = useState<Opts | null>(null);
  const [typed, setTyped] = useState('');
  const resolver = useRef<(v: boolean) => void>(() => {});
  const confirm = useCallback((o: Opts) => {
    setTyped('');
    setOpts(o);
    return new Promise<boolean>((res) => (resolver.current = res));
  }, []);
  const close = (v: boolean) => {
    resolver.current(v);
    setOpts(null);
  };
  return (
    <Ctx.Provider value={confirm}>
      {children}
      {opts && (
        <div className="fixed inset-0 z-[90] flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm" onKeyDown={(e) => e.key === 'Escape' && close(false)}>
          <div role="alertdialog" aria-modal="true" aria-labelledby="confirm-title" className="w-full max-w-md rounded-2xl border border-line bg-surface p-6 shadow-2xl">
            <h2 id="confirm-title" className="text-lg font-semibold text-fg">
              {opts.title}
            </h2>
            {opts.message && <p className="mt-2 whitespace-pre-line text-sm text-muted">{opts.message}</p>}
            {opts.requireText && (
              <label className="mt-4 block text-sm text-muted">
                Type <span className="font-mono font-semibold text-fg">{opts.requireText}</span> to confirm
                <input autoFocus value={typed} onChange={(e) => setTyped(e.target.value)} className="input mt-2" aria-label={`Type ${opts.requireText} to confirm`} />
              </label>
            )}
            <div className="mt-6 flex justify-end gap-2">
              <button type="button" autoFocus={!opts.requireText} onClick={() => close(false)} className="rounded-lg border border-line px-4 py-2 text-sm text-fg hover:bg-elevated">
                Cancel
              </button>
              <button type="button" onClick={() => close(true)} disabled={!!opts.requireText && typed !== opts.requireText} className={`rounded-lg px-4 py-2 text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-40 ${opts.danger ? 'bg-red-500 text-white hover:bg-red-400' : 'bg-accent text-bg hover:bg-sky-300'}`}>
                {opts.confirmLabel ?? 'Confirm'}
              </button>
            </div>
          </div>
        </div>
      )}
    </Ctx.Provider>
  );
}

export const useConfirm = () => useContext(Ctx);

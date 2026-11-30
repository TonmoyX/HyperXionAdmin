'use client';
import Link from 'next/link';
import { forwardRef, type ButtonHTMLAttributes, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes } from 'react';
import type { ContentStatus } from '@/lib/types';
import { label as fmtLabel } from '@/lib/format';

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'success';
const VARIANTS: Record<Variant, string> = {
  primary: 'bg-accent text-bg hover:bg-sky-300',
  secondary: 'border border-line bg-elevated/60 text-fg hover:border-accent/50',
  ghost: 'text-muted hover:bg-elevated hover:text-fg',
  danger: 'border border-red-400/40 bg-red-500/10 text-red-200 hover:bg-red-500/20',
  success: 'bg-emerald-500 text-white hover:bg-emerald-400',
};

export function Button({ variant = 'secondary', loading, children, className = '', ...p }: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; loading?: boolean }) {
  return (
    <button
      type="button"
      {...p}
      disabled={p.disabled || loading}
      className={`inline-flex items-center justify-center gap-2 rounded-lg px-3.5 py-2 text-sm font-medium transition disabled:cursor-not-allowed disabled:opacity-50 ${VARIANTS[variant]} ${className}`}
    >
      {loading && <Spinner />}
      {children}
    </button>
  );
}

export function LinkButton({ href, children, variant = 'secondary', external }: { href: string; children: ReactNode; variant?: Variant; external?: boolean }) {
  const cls = `inline-flex items-center justify-center gap-2 rounded-lg px-3.5 py-2 text-sm font-medium transition ${VARIANTS[variant]}`;
  return external ? (
    <a href={href} target="_blank" rel="noopener noreferrer" className={cls}>
      {children}
    </a>
  ) : (
    <Link href={href} className={cls}>
      {children}
    </Link>
  );
}

export function Spinner({ className = 'h-4 w-4' }: { className?: string }) {
  return <span className={`inline-block animate-spin rounded-full border-2 border-current border-t-transparent ${className}`} aria-hidden />;
}

export function PageHeader({ title, description, actions, back }: { title: string; description?: ReactNode; actions?: ReactNode; back?: { href: string; label: string } }) {
  return (
    <div className="mb-6 flex flex-col gap-4 border-b border-line/60 pb-5 md:flex-row md:items-end md:justify-between">
      <div>
        {back && (
          <Link href={back.href} className="mb-2 inline-block text-xs text-muted hover:text-fg">
            ← {back.label}
          </Link>
        )}
        <h1 className="text-2xl font-semibold tracking-tight text-fg">{title}</h1>
        {description && <p className="mt-1 text-sm text-muted">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

export function Card({ title, description, children, actions, className = '' }: { title?: string; description?: string; children: ReactNode; actions?: ReactNode; className?: string }) {
  return (
    <section className={`rounded-2xl border border-line/70 bg-surface/80 ${className}`}>
      {(title || actions) && (
        <header className="flex items-start justify-between gap-4 border-b border-line/60 px-5 py-4">
          <div>
            {title && <h2 className="font-semibold text-fg">{title}</h2>}
            {description && <p className="mt-0.5 text-xs text-muted">{description}</p>}
          </div>
          {actions}
        </header>
      )}
      <div className="p-5">{children}</div>
    </section>
  );
}

export function Field({ label, hint, error, children, required, className = '' }: { label: string; hint?: string; error?: string; children: ReactNode; required?: boolean; className?: string }) {
  return (
    <label className={`block ${className}`}>
      <span className="mb-1.5 block text-xs font-medium text-fg">
        {label}
        {required && <span className="text-red-300"> *</span>}
      </span>
      {children}
      {error ? <span className="mt-1 block text-xs text-red-300">{error}</span> : hint ? <span className="mt-1 block text-xs text-muted">{hint}</span> : null}
    </label>
  );
}

export const Input = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement>>(function Input(p, ref) {
  return <input ref={ref} {...p} className={`input ${p.className ?? ''}`} />;
});
export const Textarea = forwardRef<HTMLTextAreaElement, TextareaHTMLAttributes<HTMLTextAreaElement>>(function Textarea(p, ref) {
  return <textarea ref={ref} {...p} className={`input ${p.className ?? ''}`} />;
});
export const Select = forwardRef<HTMLSelectElement, SelectHTMLAttributes<HTMLSelectElement>>(function Select(p, ref) {
  return <select ref={ref} {...p} className={`input ${p.className ?? ''}`} />;
});
export const Checkbox = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement> & { label: string; hint?: string }>(function Checkbox({ label, hint, ...p }, ref) {
  return (
    <label className="flex cursor-pointer items-start gap-3">
      <input ref={ref} type="checkbox" {...p} className="mt-0.5 h-4 w-4 rounded border-line accent-sky-400" />
      <span>
        <span className="block text-sm text-fg">{label}</span>
        {hint && <span className="block text-xs text-muted">{hint}</span>}
      </span>
    </label>
  );
});

const TONES = {
  draft: 'bg-slate-400/10 text-slate-300 ring-slate-400/30',
  published: 'bg-emerald-400/10 text-emerald-300 ring-emerald-400/30',
  scheduled: 'bg-sky-400/10 text-sky-300 ring-sky-400/30',
  archived: 'bg-amber-400/10 text-amber-300 ring-amber-400/30',
  info: 'bg-sky-400/10 text-sky-300 ring-sky-400/30',
  indigo: 'bg-indigo-400/10 text-indigo-300 ring-indigo-400/30',
  danger: 'bg-red-400/10 text-red-300 ring-red-400/30',
  success: 'bg-emerald-400/10 text-emerald-300 ring-emerald-400/30',
  warning: 'bg-amber-400/10 text-amber-300 ring-amber-400/30',
  neutral: 'bg-slate-400/10 text-slate-300 ring-slate-400/30',
};
export type BadgeTone = keyof typeof TONES;

export function Badge({ tone = 'neutral', children }: { tone?: BadgeTone; children: ReactNode }) {
  return <span className={`inline-flex items-center whitespace-nowrap rounded-full px-2 py-0.5 text-[11px] font-medium ring-1 ring-inset ${TONES[tone]}`}>{children}</span>;
}

export function StatusBadge({ status, publishedAt }: { status: ContentStatus; publishedAt?: string | null }) {
  const scheduled = status === 'published' && publishedAt && new Date(publishedAt) > new Date();
  return <Badge tone={scheduled ? 'scheduled' : status}>{scheduled ? 'Scheduled' : fmtLabel(status)}</Badge>;
}

const OP_TONE: Record<string, BadgeTone> = { planned: 'indigo', in_progress: 'info', on_hold: 'warning', completed: 'success', cancelled: 'danger' };
export function OpStatusBadge({ status }: { status: string }) {
  return <Badge tone={OP_TONE[status] ?? 'neutral'}>{fmtLabel(status)}</Badge>;
}

export function EmptyState({ title, message, action }: { title: string; message?: string; action?: ReactNode }) {
  return (
    <div className="rounded-xl border border-dashed border-line px-6 py-12 text-center">
      <p className="font-medium text-fg">{title}</p>
      {message && <p className="mx-auto mt-1 max-w-sm text-sm text-muted">{message}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function ErrorState({ error, retry }: { error: unknown; retry?: () => void }) {
  return (
    <div role="alert" className="rounded-xl border border-red-400/30 bg-red-500/5 px-5 py-4 text-sm text-red-200">
      <p className="font-medium">Could not load data.</p>
      <p className="mt-1 text-red-200/80">{error instanceof Error ? error.message : String(error)}</p>
      {retry && (
        <button type="button" onClick={retry} className="mt-3 text-xs underline">
          Retry
        </button>
      )}
    </div>
  );
}

export function LoadingRows({ rows = 5 }: { rows?: number }) {
  return (
    <div className="space-y-2" aria-busy="true" aria-label="Loading">
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="h-11 animate-pulse rounded-lg bg-elevated/60" />
      ))}
    </div>
  );
}

export function Tabs<T extends string>({ tabs, value, onChange }: { tabs: { id: T; label: string; count?: number }[]; value: T; onChange: (v: T) => void }) {
  return (
    <div role="tablist" className="mb-5 flex gap-1 overflow-x-auto border-b border-line/60">
      {tabs.map((t) => (
        <button type="button"
          key={t.id}
          role="tab"
          aria-selected={value === t.id}
          onClick={() => onChange(t.id)}
          className={`-mb-px whitespace-nowrap border-b-2 px-4 py-2.5 text-sm transition ${value === t.id ? 'border-accent text-fg' : 'border-transparent text-muted hover:text-fg'}`}
        >
          {t.label}
          {t.count !== undefined && <span className="ml-1.5 rounded-full bg-elevated px-1.5 text-[11px] text-muted">{t.count}</span>}
        </button>
      ))}
    </div>
  );
}

export function Pager({ page, totalPages, total, onPage }: { page: number; totalPages: number; total: number; onPage: (p: number) => void }) {
  if (total === 0) return null;
  return (
    <div className="mt-4 flex items-center justify-between text-xs text-muted">
      <span>{total} total</span>
      <div className="flex items-center gap-2">
        <Button variant="ghost" disabled={page <= 1} onClick={() => onPage(page - 1)}>
          ← Prev
        </Button>
        <span className="tabular-nums">
          {page} / {totalPages}
        </span>
        <Button variant="ghost" disabled={page >= totalPages} onClick={() => onPage(page + 1)}>
          Next →
        </Button>
      </div>
    </div>
  );
}

/** Searchable, filterable data table shell. */
export function Table({ head, children }: { head: ReactNode[]; children: ReactNode }) {
  return (
    <div className="overflow-x-auto rounded-xl border border-line/70">
      <table className="w-full text-left text-sm">
        <thead className="bg-elevated/50 text-xs uppercase tracking-wider text-muted">
          <tr>
            {head.map((h, i) => (
              <th key={i} className="px-4 py-3 font-medium">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-line/50">{children}</tbody>
      </table>
    </div>
  );
}

export function Td({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <td className={`px-4 py-3 align-middle ${className}`}>{children}</td>;
}

export function Toolbar({ children }: { children: ReactNode }) {
  return <div className="mb-4 flex flex-wrap items-center gap-2">{children}</div>;
}

export function Stat({ label, value, hint, tone }: { label: string; value: ReactNode; hint?: string; tone?: 'ok' | 'warn' | 'bad' }) {
  return (
    <div className="rounded-2xl border border-line/70 bg-surface/80 p-5">
      <p className="text-xs uppercase tracking-wider text-muted">{label}</p>
      <p className={`mt-2 text-3xl font-semibold tabular-nums ${tone === 'bad' ? 'text-red-300' : tone === 'warn' ? 'text-amber-300' : 'text-fg'}`}>{value}</p>
      {hint && <p className="mt-1 text-xs text-muted">{hint}</p>}
    </div>
  );
}

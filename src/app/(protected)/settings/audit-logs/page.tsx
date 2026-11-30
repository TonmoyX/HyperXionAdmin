'use client';
import { useQuery } from '@tanstack/react-query';
import { Fragment, useState } from 'react';
import { api, qs } from '@/lib/api';
import { useDebounced } from '@/lib/hooks';
import { fmtDate } from '@/lib/format';
import { Badge, EmptyState, ErrorState, Input, LoadingRows, PageHeader, Pager, Select, Table, Td, Toolbar } from '@/components/ui';

interface Log {
  id: string;
  action: string;
  entityType: string;
  entityId: string | null;
  beforeData: unknown;
  afterData: unknown;
  requestId: string | null;
  createdAt: string;
  actor: { displayName: string; email: string } | null;
}

const ENTITY_TYPES = ['user', 'celestial_body', 'spacecraft', 'document', 'media', 'mission', 'mission_update', 'roadmap_item', 'milestone', 'quiz', 'question', 'answer_option', 'quiz_category', 'page', 'navigation_item', 'site_setting', 'article'];

export default function AuditLogsPage() {
  const [q, setQ] = useState('');
  const [entityType, setEntityType] = useState('');
  const [page, setPage] = useState(1);
  const [open, setOpen] = useState<string | null>(null);
  const dq = useDebounced(q);
  const { data, isLoading, isError, error, refetch } = useQuery({ queryKey: ['audit', { dq, entityType, page }], queryFn: () => api.list<Log>(`/admin/audit-logs${qs({ q: dq, entityType, page, limit: 50 })}`) });
  return (
    <>
      <PageHeader title="Audit logs" description="Append-only record of sign-ins and administrative changes. Credentials are never stored." />
      <Toolbar>
        <Input placeholder="Search action…" value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} className="max-w-xs" />
        <Select value={entityType} onChange={(e) => { setEntityType(e.target.value); setPage(1); }} className="w-52" aria-label="Entity">
          <option value="">All entities</option>
          {ENTITY_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
        </Select>
      </Toolbar>
      {isError ? <ErrorState error={error} retry={refetch} /> : isLoading ? <LoadingRows /> : !data?.items.length ? <EmptyState title="No audit events" /> : (
        <>
          <Table head={['Time', 'Action', 'Entity', 'Actor', 'Request', '']}>
            {data.items.map((l) => (
              <Fragment key={l.id}>
                <tr className="hover:bg-elevated/30">
                  <Td className="whitespace-nowrap text-muted">{fmtDate(l.createdAt, true)}</Td>
                  <Td><Badge tone={l.action.includes('failed') || l.action.includes('blocked') ? 'danger' : l.action.includes('publish') ? 'success' : l.action.includes('archiv') || l.action.includes('delet') ? 'warning' : 'neutral'}>{l.action}</Badge></Td>
                  <Td className="text-xs text-muted">{l.entityType}{l.entityId ? <span className="block font-mono">{l.entityId.slice(0, 13)}</span> : null}</Td>
                  <Td className="text-muted">{l.actor?.displayName ?? '—'}</Td>
                  <Td className="font-mono text-[11px] text-muted">{l.requestId?.slice(0, 8) ?? '—'}</Td>
                  <Td>{(l.beforeData || l.afterData) ? <button type="button" className="text-xs text-accent" onClick={() => setOpen(open === l.id ? null : l.id)}>{open === l.id ? 'Hide' : 'Details'}</button> : null}</Td>
                </tr>
                {open === l.id && (
                  <tr key={`${l.id}-d`}>
                    <td colSpan={6} className="bg-bg/60 px-4 py-3">
                      <div className="grid gap-3 md:grid-cols-2">
                        {(['beforeData', 'afterData'] as const).map((k) => (
                          <div key={k}>
                            <p className="mb-1 text-xs font-medium text-muted">{k === 'beforeData' ? 'Before' : 'After'}</p>
                            <pre className="max-h-72 overflow-auto rounded-lg bg-surface p-3 text-[11px] text-fg">{l[k] ? JSON.stringify(l[k], null, 2) : '—'}</pre>
                          </div>
                        ))}
                      </div>
                    </td>
                  </tr>
                )}
              </Fragment>
            ))}
          </Table>
          <Pager page={data.meta.page} totalPages={data.meta.totalPages} total={data.meta.total} onPage={setPage} />
        </>
      )}
    </>
  );
}

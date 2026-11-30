'use client';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { api, errorMessage } from '@/lib/api';
import { fmtBytes, fmtDate } from '@/lib/format';
import { useAction } from '@/lib/mutations';
import { Badge, Button, Card, Checkbox, ErrorState, Field, Input, LoadingRows, PageHeader, Select, Stat } from '@/components/ui';
import { useConfirm } from '@/components/confirm';
import { useToast } from '@/components/toast';

interface Status {
  credentialSource: 'env' | 'admin' | null;
  envAvailable: boolean;
  accountId: string;
  bucket: string;
  accessKeyId: string;
  hasSecret: boolean;
  publicBaseUrl: string;
  configured: boolean;
  enabled: boolean;
  activeProvider: string;
  lastTest: { at: string; ok: boolean; results: { step: string; ok: boolean; message?: string }[] } | null;
  corsConfiguredAt: string | null;
  corsOrigins: string[];
  backup: { enabled: boolean; schedule: 'daily' | 'weekly'; retention: number; bucket: string; lastBackupAt: string | null; lastError: string | null };
  media: Record<string, { files: number; bytes: number }>;
  migration: { status: string; direction?: string; total: number; done: number; failed: number; errors: string[]; startedAt?: string; finishedAt?: string };
}
interface Backup {
  key: string;
  bytes: number;
  createdAt: string | null;
}
type ConnValues = { accountId: string; bucket: string; accessKeyId: string; secretAccessKey: string; publicBaseUrl: string };
type BackupValues = { enabled: boolean; schedule: 'daily' | 'weekly'; retention: number; bucket: string };

const KEY = ['integrations', 'cloudflare'];

function Toggle({ checked, disabled, onChange, label }: { checked: boolean; disabled?: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full transition disabled:cursor-not-allowed disabled:opacity-40 ${checked ? 'bg-emerald-500' : 'bg-elevated ring-1 ring-line'}`}
    >
      <span className={`inline-block h-5 w-5 rounded-full bg-white shadow transition ${checked ? 'translate-x-6' : 'translate-x-1'}`} />
    </button>
  );
}

export default function CloudflareStoragePage() {
  const qc = useQueryClient();
  const toast = useToast();
  const confirm = useConfirm();
  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: KEY,
    queryFn: () => api.get<Status>('/admin/integrations/cloudflare'),
    refetchInterval: (q) => ((q.state.data as Status | undefined)?.migration.status === 'running' ? 1500 : false),
  });
  const backups = useQuery({ queryKey: [...KEY, 'backups'], queryFn: () => api.get<Backup[]>('/admin/integrations/cloudflare/backups'), enabled: !!data?.configured, retry: false });
  const conn = useForm<ConnValues>();
  const bk = useForm<BackupValues>();
  const [deleteSource, setDeleteSource] = useState(false);

  useEffect(() => {
    if (!data) return;
    conn.reset({ accountId: data.accountId, bucket: data.bucket, accessKeyId: '', secretAccessKey: '', publicBaseUrl: data.publicBaseUrl });
    bk.reset({ enabled: data.backup.enabled, schedule: data.backup.schedule, retention: data.backup.retention, bucket: data.backup.bucket });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data?.accountId, data?.bucket, data?.publicBaseUrl, data?.backup.enabled, data?.backup.schedule, data?.backup.retention, data?.backup.bucket]);

  const inv = [KEY];
  const saveConn = useAction(
    (v: ConnValues) =>
      // Only filled-in fields are sent; empty secret/key fields keep the saved values.
      api.patch(
        '/admin/integrations/cloudflare',
        Object.fromEntries(Object.entries(v).map(([k, val]) => [k, val.trim()]).filter(([, val]) => val !== '')),
      ),
    { success: 'Cloudflare settings saved. Run a connection test next.', invalidate: inv },
  );
  const test = useAction(() => api.post<{ ok: boolean }>('/admin/integrations/cloudflare/test'), {
    invalidate: inv,
    onSuccess: (r) => (r.ok ? toast.success('Connection test passed.') : toast.error('Connection test failed — see the results below.')),
  });
  const cors = useAction(() => api.post('/admin/integrations/cloudflare/cors'), { success: 'CORS rule applied to the bucket.', invalidate: inv });
  const toggle = useAction((on: boolean) => api.post(`/admin/integrations/cloudflare/${on ? 'enable' : 'disable'}`), {
    invalidate: inv,
    onSuccess: () => toast.success('Storage setting updated.'),
  });
  const migrate = useAction((direction: 'to-r2' | 'to-local') => api.post('/admin/integrations/cloudflare/migration', { direction, deleteSource }), { success: 'Migration started.', invalidate: inv });
  const saveBackup = useAction((v: BackupValues) => api.patch('/admin/integrations/cloudflare', { backup: { enabled: v.enabled, schedule: v.schedule, retention: Number(v.retention), bucket: v.bucket.trim() } }), {
    success: 'Backup settings saved.',
    invalidate: inv,
  });
  const backupNow = useAction(() => api.post<{ bytes: number }>('/admin/integrations/cloudflare/backups'), {
    invalidate: [KEY, [...KEY, 'backups']],
    onSuccess: (r) => toast.success(`Backup stored on Cloudflare (${fmtBytes(r.bytes)}).`),
  });
  const disconnect = useAction(() => api.post('/admin/integrations/cloudflare/disconnect'), { success: 'Cloudflare disconnected.', invalidate: inv });
  const resetToEnv = useAction(() => api.post('/admin/integrations/cloudflare/disconnect'), { success: 'Now using the values from BackendHyp/.env.', invalidate: inv });

  const download = async (key: string) => {
    try {
      const r = await api.get<{ url: string }>(`/admin/integrations/cloudflare/backups/download?key=${encodeURIComponent(key)}`);
      window.open(r.url, '_blank', 'noopener');
    } catch (e) {
      toast.error(errorMessage(e));
    }
  };

  useEffect(() => {
    if (data?.migration.status && data.migration.status !== 'running') qc.invalidateQueries({ queryKey: ['media'] });
  }, [data?.migration.status, qc]);

  if (isError) return <ErrorState error={error} retry={refetch} />;
  if (isLoading || !data) return <LoadingRows rows={8} />;

  const local = data.media.local ?? { files: 0, bytes: 0 };
  const r2 = data.media.r2 ?? { files: 0, bytes: 0 };
  const m = data.migration;
  const running = m.status === 'running';
  const pct = m.total ? Math.round(((m.done + m.failed) / m.total) * 100) : 0;
  const canEnable = data.configured && !!data.lastTest?.ok;
  const fromEnv = data.credentialSource === 'env';
  const overridesEnv = data.credentialSource === 'admin' && data.envAvailable;
  const corsJson = JSON.stringify([{ AllowedOrigins: data.corsOrigins, AllowedMethods: ['GET', 'PUT', 'HEAD'], AllowedHeaders: ['content-type'], ExposeHeaders: ['ETag'], MaxAgeSeconds: 3600 }], null, 2);

  return (
    <>
      <PageHeader
        title="Cloudflare Storage"
        description="Store media on Cloudflare R2 and keep automatic backups of all site content there."
        actions={<Badge tone={data.enabled ? 'success' : 'neutral'}>New uploads → {data.enabled ? 'Cloudflare R2' : 'Local storage'}</Badge>}
      />

      <div className="space-y-6">
        <Card>
          <div className="flex flex-wrap items-center gap-5">
            <Toggle checked={data.enabled} disabled={toggle.isPending || (!data.enabled && !canEnable)} label="Store new uploads on Cloudflare R2" onChange={(v) => toggle.mutate(v)} />
            <div className="min-w-0 flex-1">
              <p className="font-semibold text-fg">Store new uploads on Cloudflare R2</p>
              <p className="text-sm text-muted">
                {data.enabled
                  ? 'On — new images, videos and PDFs go straight to your R2 bucket.'
                  : canEnable
                    ? 'Off — uploads are stored on this server. Switch on to use Cloudflare R2.'
                    : 'Save your Cloudflare credentials and pass a connection test to switch this on.'}
              </p>
            </div>
          </div>
          <div className="mt-5 grid gap-4 sm:grid-cols-3">
            <Stat label="On this server" value={local.files} hint={local.bytes ? fmtBytes(local.bytes) : '0 bytes'} />
            <Stat label="On Cloudflare R2" value={r2.files} hint={r2.bytes ? fmtBytes(r2.bytes) : '0 bytes'} />
            <Stat label="Last backup" value={data.backup.lastBackupAt ? fmtDate(data.backup.lastBackupAt) : '—'} hint={data.backup.enabled ? `Automatic · ${data.backup.schedule}` : 'Automatic backups off'} tone={data.backup.lastError ? 'warn' : undefined} />
          </div>
        </Card>

        <div className="grid gap-6 xl:grid-cols-[1.3fr_1fr]">
          <Card title="Connection" description="Credentials are stored encrypted on the server and are never sent back to the browser.">
            {fromEnv && (
              <p className="mb-4 rounded-lg border border-sky-400/30 bg-sky-400/5 px-3 py-2 text-sm text-sky-100">
                Using values from <code className="text-accent">BackendHyp/.env</code>. To change the store, fill in only the fields you want to change and press <b>Save</b> — values saved here take priority over <code className="text-accent">.env</code>.
              </p>
            )}
            {overridesEnv && (
              <p className="mb-4 rounded-lg border border-amber-400/30 bg-amber-400/5 px-3 py-2 text-sm text-amber-100">
                Using values saved here instead of <code className="text-accent">BackendHyp/.env</code>. Press <b>Use .env values</b> to switch back.
              </p>
            )}
            <form onSubmit={conn.handleSubmit((v) => saveConn.mutate(v))} className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Account ID" hint="Cloudflare dashboard → R2 → Account details"><Input {...conn.register('accountId')} placeholder="32-character ID" className="font-mono" /></Field>
                <Field label="Bucket name"><Input {...conn.register('bucket')} placeholder="hyperxion-media" className="font-mono" /></Field>
                <Field label="Access Key ID" hint={data.accessKeyId ? `Saved: ${data.accessKeyId} — leave empty to keep` : 'From an R2 API token'}><Input {...conn.register('accessKeyId')} autoComplete="off" className="font-mono" /></Field>
                <Field label="Secret Access Key" hint={data.hasSecret ? 'Saved securely — leave empty to keep' : 'Shown once when you create the token'}>
                  <Input type="password" {...conn.register('secretAccessKey')} autoComplete="new-password" placeholder={data.hasSecret ? '••••••••••••' : ''} />
                </Field>
              </div>
              <Field label="Public URL" hint="The bucket's r2.dev URL or a custom domain, e.g. https://media.hyperxion.com — used for images and PDFs on the website.">
                <Input {...conn.register('publicBaseUrl')} placeholder="https://pub-xxxx.r2.dev" />
              </Field>
              <div className="flex flex-wrap gap-2">
                <Button type="submit" variant="primary" loading={saveConn.isPending}>Save</Button>
                <Button type="button" loading={test.isPending} disabled={!data.configured} onClick={() => test.mutate(undefined)}>Test connection</Button>
                {overridesEnv && (
                  <Button
                    type="button"
                    variant="ghost"
                    className="ml-auto"
                    loading={resetToEnv.isPending}
                    onClick={async () => (await confirm({ title: 'Use BackendHyp/.env values?', message: 'The credentials saved here are removed and the CLOUDFLARE_R2_* values from .env are used again. Run Test connection afterwards.', confirmLabel: 'Use .env values' })) && resetToEnv.mutate(undefined)}
                  >
                    Use .env values
                  </Button>
                )}
                {data.configured && data.credentialSource === 'admin' && !data.envAvailable && (
                  <Button
                    type="button"
                    variant="ghost"
                    className="ml-auto text-red-300"
                    disabled={r2.files > 0}
                    title={r2.files > 0 ? 'Move media back to local storage first' : undefined}
                    onClick={async () => (await confirm({ title: 'Disconnect Cloudflare?', message: 'Credentials are removed. Uploads and backups stop using R2.', danger: true, confirmLabel: 'Disconnect' })) && disconnect.mutate(undefined)}
                  >
                    Disconnect
                  </Button>
                )}
              </div>
            </form>
            {data.lastTest && (
              <div className={`mt-5 rounded-xl border p-4 ${data.lastTest.ok ? 'border-emerald-400/30 bg-emerald-400/5' : 'border-red-400/30 bg-red-500/5'}`}>
                <p className="text-sm font-medium text-fg">
                  Last test {data.lastTest.ok ? 'passed' : 'failed'} · <span className="text-muted">{fmtDate(data.lastTest.at, true)}</span>
                </p>
                <ul className="mt-2 space-y-1 text-sm">
                  {data.lastTest.results.map((r) => (
                    <li key={r.step} className={r.ok ? 'text-emerald-200' : 'text-red-200'}>
                      {r.ok ? '✓' : '✗'} {r.step}
                      {r.message && <span className="block pl-5 text-xs text-muted">{r.message}</span>}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </Card>

          <Card title="Setup guide" description="One-time steps in the Cloudflare dashboard.">
            <ol className="list-decimal space-y-2 pl-5 text-sm text-muted">
              <li>Open <b className="text-fg">R2 Object Storage</b> and create a bucket (e.g. <code className="text-accent">hyperxion-media</code>).</li>
              <li>In the bucket&apos;s <b className="text-fg">Settings</b>, enable the <b className="text-fg">r2.dev public URL</b> or connect a <b className="text-fg">custom domain</b>. Paste that URL above.</li>
              <li>Under <b className="text-fg">Manage API tokens</b>, create a token with <b className="text-fg">Object Read &amp; Write</b> for this bucket. Copy the Access Key ID and Secret here.</li>
              <li>Allow uploads from the Control Center (CORS) — apply it automatically, or paste the rule below into the bucket&apos;s CORS policy.</li>
              <li>Press <b className="text-fg">Test connection</b>, then switch the toggle on.</li>
              <li className="list-none pl-0 text-xs">Prefer a file? Put the same five values in <code className="text-accent">BackendHyp/.env</code> as <code className="text-accent">CLOUDFLARE_R2_*</code> and restart the API.</li>
            </ol>
            <pre className="mt-4 max-h-48 overflow-auto rounded-lg bg-bg/70 p-3 text-[11px] text-fg">{corsJson}</pre>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <Button type="button" disabled={!data.configured} loading={cors.isPending} onClick={() => cors.mutate(undefined)}>Apply CORS automatically</Button>
              <Button type="button" variant="ghost" onClick={() => navigator.clipboard.writeText(corsJson).then(() => toast.info('CORS rule copied.'))}>Copy rule</Button>
              {data.corsConfiguredAt && <span className="text-xs text-emerald-300">Applied {fmtDate(data.corsConfiguredAt, true)}</span>}
            </div>
            <p className="mt-2 text-xs text-muted">Automatic setup needs a token with Admin Read &amp; Write; otherwise copy the rule.</p>
          </Card>
        </div>

        <Card title="Move existing media" description="Copies every file (originals and optimized versions), verifies each one, then updates the website to use the new location.">
          {running ? (
            <div>
              <div className="mb-2 flex justify-between text-sm">
                <span className="text-fg">Moving {m.direction === 'to-r2' ? 'to Cloudflare R2' : 'back to this server'}…</span>
                <span className="tabular-nums text-muted">{m.done + m.failed} / {m.total}</span>
              </div>
              <div className="h-2.5 overflow-hidden rounded-full bg-elevated"><div className="h-full rounded-full bg-accent transition-all" style={{ width: `${pct}%` }} /></div>
              <p className="mt-2 text-xs text-muted">You can leave this page — the move continues on the server.</p>
            </div>
          ) : (
            <div className="space-y-4">
              {m.status !== 'idle' && (
                <p className={`text-sm ${m.status === 'completed' ? 'text-emerald-300' : 'text-amber-300'}`}>
                  Last move {m.direction === 'to-r2' ? 'to R2' : 'to local'}: {m.done} moved{m.failed ? `, ${m.failed} failed` : ''} · {fmtDate(m.finishedAt, true)}
                </p>
              )}
              {m.errors.length > 0 && (
                <ul className="max-h-32 overflow-auto rounded-lg bg-red-500/5 p-3 text-xs text-red-200">{m.errors.map((e) => <li key={e}>{e}</li>)}</ul>
              )}
              <Checkbox label="Delete the original copy after each file is verified" hint="Frees space at the source. Leave unticked to keep a copy." checked={deleteSource} onChange={(e) => setDeleteSource(e.target.checked)} />
              <div className="flex flex-wrap gap-2">
                <Button
                  variant="primary"
                  disabled={!canEnable || local.files === 0}
                  loading={migrate.isPending}
                  onClick={async () => (await confirm({ title: `Move ${local.files} file(s) to Cloudflare R2?`, message: 'Website images will switch to the R2 public URL once each file is copied and verified.', confirmLabel: 'Start moving' })) && migrate.mutate('to-r2')}
                >
                  Move {local.files} file(s) to Cloudflare R2
                </Button>
                <Button
                  disabled={!data.configured || r2.files === 0}
                  loading={migrate.isPending}
                  onClick={async () => (await confirm({ title: `Move ${r2.files} file(s) back to this server?`, confirmLabel: 'Start moving' })) && migrate.mutate('to-local')}
                >
                  Move {r2.files} file(s) back to this server
                </Button>
              </div>
            </div>
          )}
        </Card>

        <Card
          title="Content backups"
          description="Exports every planet, mission, quiz, page, setting, article, document and media record to a compressed JSON file in R2. Passwords, sessions and secrets are never included."
          actions={<Button variant="primary" disabled={!data.configured} loading={backupNow.isPending} onClick={() => backupNow.mutate(undefined)}>Back up now</Button>}
        >
          <form onSubmit={bk.handleSubmit((v) => saveBackup.mutate(v))} className="grid gap-4 md:grid-cols-[auto_1fr_1fr_1.4fr_auto] md:items-end">
            <Checkbox label="Automatic backups" {...bk.register('enabled')} />
            <Field label="Schedule">
              <Select {...bk.register('schedule')}>
                <option value="daily">Daily</option>
                <option value="weekly">Weekly</option>
              </Select>
            </Field>
            <Field label="Keep last"><Input type="number" min={1} max={365} {...bk.register('retention', { valueAsNumber: true })} /></Field>
            <Field label="Backup bucket (optional)" hint="Use a private bucket; empty = media bucket"><Input {...bk.register('bucket')} placeholder="hyperxion-backups" className="font-mono" /></Field>
            <Button type="submit" loading={saveBackup.isPending} disabled={!data.configured}>Save</Button>
          </form>
          {data.backup.lastError && <p className="mt-3 rounded-lg bg-amber-400/10 px-3 py-2 text-xs text-amber-200">Last backup error: {data.backup.lastError}</p>}
          <div className="mt-5">
            {!data.configured ? (
              <p className="text-sm text-muted">Connect Cloudflare to start backing up.</p>
            ) : backups.isLoading ? (
              <LoadingRows rows={2} />
            ) : backups.isError ? (
              <p className="text-sm text-amber-300">Could not list backups: {errorMessage(backups.error)}</p>
            ) : !backups.data?.length ? (
              <p className="text-sm text-muted">No backups yet.</p>
            ) : (
              <ul className="divide-y divide-line/50 rounded-xl border border-line/70">
                {backups.data.map((b) => (
                  <li key={b.key} className="flex flex-wrap items-center gap-3 px-4 py-2.5 text-sm">
                    <span className="min-w-0 flex-1 truncate font-mono text-xs text-fg">{b.key.split('/').pop()}</span>
                    <span className="text-xs text-muted">{fmtBytes(b.bytes)}</span>
                    <span className="text-xs text-muted">{fmtDate(b.createdAt, true)}</span>
                    <Button variant="ghost" className="px-2.5 py-1 text-xs" onClick={() => download(b.key)}>Download</Button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </Card>
      </div>
    </>
  );
}

'use client';
/* eslint-disable @next/next/no-img-element */
import { useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { api, setCsrfToken } from '@/lib/api';
import { useAction } from '@/lib/mutations';
import { useSession } from '@/lib/session';
import { fmtDate } from '@/lib/format';
import { Badge, Button, Card, Field, Input, PageHeader } from '@/components/ui';

export default function SecurityPage() {
  const { user, session } = useSession();
  const router = useRouter();
  const qc = useQueryClient();
  const pw = useForm<{ currentPassword: string; newPassword: string; confirm: string }>();
  const [setup, setSetup] = useState<{ qrCodeDataUrl: string; secret: string } | null>(null);
  const [code, setCode] = useState('');

  const change = useAction((v: { currentPassword: string; newPassword: string }) => api.post('/auth/change-password', v), {
    success: 'Password changed. Please sign in again.',
    onSuccess: () => {
      setCsrfToken(null);
      qc.clear();
      router.replace('/login');
    },
  });
  const begin = useAction(() => api.post<{ qrCodeDataUrl: string; secret: string }>('/auth/mfa/setup'), { onSuccess: setSetup });
  const verify = useAction(() => api.post('/auth/mfa/verify', { code }), {
    success: 'Multi-factor authentication enabled. Other sessions were signed out.',
    invalidate: [['session']],
    onSuccess: () => {
      setSetup(null);
      setCode('');
    },
  });

  return (
    <>
      <PageHeader title="Security" description="Password, multi-factor authentication and session details for your account." />
      <div className="grid max-w-5xl gap-6 lg:grid-cols-2">
        <Card title="Multi-factor authentication" description="Required before production use.">
          <p className="mb-4 text-sm">Status: {user.mfaEnabled ? <Badge tone="success">Enabled</Badge> : <Badge tone="warning">Not enabled</Badge>}</p>
          {!setup ? (
            <Button variant={user.mfaEnabled ? 'secondary' : 'primary'} loading={begin.isPending} onClick={() => begin.mutate(undefined)}>
              {user.mfaEnabled ? 'Reconfigure authenticator' : 'Set up authenticator app'}
            </Button>
          ) : (
            <div className="space-y-4">
              <p className="text-sm text-muted">Scan with Google Authenticator, 1Password, Authy or similar, then enter the 6-digit code.</p>
              <img src={setup.qrCodeDataUrl} alt="Authenticator QR code" width={200} height={200} className="rounded-lg bg-white p-2" />
              <p className="break-all font-mono text-xs text-muted">Manual key: {setup.secret}</p>
              <Field label="Verification code">
                <Input inputMode="numeric" maxLength={6} value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))} />
              </Field>
              <div className="flex gap-2">
                <Button variant="primary" disabled={code.length !== 6} loading={verify.isPending} onClick={() => verify.mutate(undefined)}>Verify & enable</Button>
                <Button variant="ghost" onClick={() => setSetup(null)}>Cancel</Button>
              </div>
            </div>
          )}
        </Card>
        <Card title="Change password" description="At least 12 characters with upper and lower case letters and a number. All sessions are signed out.">
          <form onSubmit={pw.handleSubmit((v) => change.mutate({ currentPassword: v.currentPassword, newPassword: v.newPassword }))} className="space-y-4">
            <Field label="Current password"><Input type="password" autoComplete="current-password" {...pw.register('currentPassword', { required: true })} /></Field>
            <Field label="New password" error={pw.formState.errors.newPassword?.message}>
              <Input type="password" autoComplete="new-password" {...pw.register('newPassword', { required: true, minLength: { value: 12, message: 'At least 12 characters' }, validate: (v) => (/[a-z]/.test(v) && /[A-Z]/.test(v) && /\d/.test(v)) || 'Use upper and lower case letters and a number' })} />
            </Field>
            <Field label="Confirm new password" error={pw.formState.errors.confirm?.message}>
              <Input type="password" autoComplete="new-password" {...pw.register('confirm', { validate: (v, all) => v === all.newPassword || 'Passwords do not match' })} />
            </Field>
            <Button type="submit" variant="primary" loading={change.isPending}>Change password</Button>
          </form>
        </Card>
        <Card title="Current session">
          <dl className="space-y-2 text-sm">
            <div className="flex justify-between"><dt className="text-muted">Signed in as</dt><dd className="text-fg">{user.email}</dd></div>
            <div className="flex justify-between"><dt className="text-muted">Roles</dt><dd className="text-fg">{user.roles.join(', ')}</dd></div>
            <div className="flex justify-between"><dt className="text-muted">Session expires</dt><dd className="text-fg">{fmtDate(session.expiresAt, true)}</dd></div>
          </dl>
          <p className="mt-4 text-xs text-muted">Forgot your password? An operator can run <code className="text-accent">npm run admin:reset-password -- your@email</code> on the server.</p>
        </Card>
      </div>
    </>
  );
}

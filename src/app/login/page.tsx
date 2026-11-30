'use client';
/* eslint-disable @next/next/no-img-element */
import { useQueryClient } from '@tanstack/react-query';
import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { api, errorMessage, setCsrfToken } from '@/lib/api';
import type { SessionInfo } from '@/lib/types';
import { Button, Field, Input } from '@/components/ui';

type Step = 'credentials' | 'mfa' | 'mfa-setup';

function LoginInner() {
  const router = useRouter();
  const params = useSearchParams();
  const qc = useQueryClient();
  const [step, setStep] = useState<Step>('credentials');
  const [error, setError] = useState<string | null>(params.get('expired') ? 'Your session expired. Please sign in again.' : null);
  const [setup, setSetup] = useState<{ qrCodeDataUrl: string; secret: string } | null>(null);
  const creds = useForm<{ email: string; password: string }>();
  const mfa = useForm<{ code: string }>();

  const finish = async () => {
    await qc.invalidateQueries({ queryKey: ['session'] });
    router.replace('/dashboard');
  };

  // Resume MFA step when redirected from a protected page.
  useEffect(() => {
    if (params.get('step') !== 'mfa') return;
    api
      .get<SessionInfo>('/auth/session')
      .then(async (s) => {
        setCsrfToken(s.csrfToken);
        if (s.mfaRequired) setStep('mfa');
        else if (s.mfaSetupRequired) {
          setStep('mfa-setup');
          setSetup(await api.post('/auth/mfa/setup'));
        }
      })
      .catch(() => setStep('credentials'));
  }, [params]);

  const onLogin = creds.handleSubmit(async (v) => {
    setError(null);
    try {
      const r = await api.post<{ mfaRequired: boolean; mfaSetupRequired: boolean; csrfToken: string }>('/auth/login', v);
      setCsrfToken(r.csrfToken);
      if (r.mfaRequired) setStep('mfa');
      else if (r.mfaSetupRequired) {
        setStep('mfa-setup');
        setSetup(await api.post('/auth/mfa/setup'));
      } else await finish();
    } catch (e) {
      setError(errorMessage(e));
    }
  });

  const onMfa = mfa.handleSubmit(async (v) => {
    setError(null);
    try {
      await api.post('/auth/mfa/verify', { code: v.code.replace(/\s/g, '') });
      await finish();
    } catch (e) {
      setError(errorMessage(e));
      mfa.reset();
    }
  });

  return (
    <div className="flex min-h-screen items-center justify-center bg-[radial-gradient(900px_500px_at_70%_-10%,rgb(129_140_248/0.18),transparent_60%),radial-gradient(700px_400px_at_10%_110%,rgb(56_189_248/0.12),transparent_60%)] p-4">
      <div className="w-full max-w-sm">
        <div className="mb-8 flex flex-col items-center text-center">
          <span className="h-11 w-11 rounded-full bg-gradient-to-br from-sky-300 to-indigo-500 shadow-[0_0_30px_rgb(56_189_248/0.6)]" />
          <h1 className="mt-4 text-sm font-semibold tracking-[0.25em] text-fg">HYPERXION</h1>
          <p className="text-xs uppercase tracking-[0.25em] text-muted">Control Center</p>
        </div>
        <div className="rounded-2xl border border-line/70 bg-surface/90 p-6 shadow-2xl">
          {error && (
            <p role="alert" className="mb-4 rounded-lg border border-red-400/30 bg-red-500/10 px-3 py-2 text-sm text-red-200">
              {error}
            </p>
          )}
          {step === 'credentials' && (
            <form onSubmit={onLogin} className="space-y-4" noValidate>
              <Field label="Email" error={creds.formState.errors.email?.message}>
                <Input type="email" autoComplete="username" autoFocus {...creds.register('email', { required: 'Email is required' })} aria-invalid={!!creds.formState.errors.email} />
              </Field>
              <Field label="Password" error={creds.formState.errors.password?.message}>
                <Input type="password" autoComplete="current-password" {...creds.register('password', { required: 'Password is required' })} aria-invalid={!!creds.formState.errors.password} />
              </Field>
              <Button type="submit" variant="primary" className="w-full" loading={creds.formState.isSubmitting}>
                Sign in
              </Button>
              <p className="text-center text-[11px] text-muted">Access is restricted to authorized administrators. All sign-ins are logged.</p>
            </form>
          )}
          {step === 'mfa' && (
            <form onSubmit={onMfa} className="space-y-4">
              <p className="text-sm text-muted">Enter the 6-digit code from your authenticator app.</p>
              <Field label="Verification code">
                <Input inputMode="numeric" autoComplete="one-time-code" autoFocus maxLength={7} {...mfa.register('code', { required: true, pattern: /^\d{3}\s?\d{3}$/ })} />
              </Field>
              <Button type="submit" variant="primary" className="w-full" loading={mfa.formState.isSubmitting}>
                Verify
              </Button>
            </form>
          )}
          {step === 'mfa-setup' && (
            <form onSubmit={onMfa} className="space-y-4">
              <p className="text-sm text-muted">Multi-factor authentication is required. Scan this QR code with an authenticator app, then enter the code.</p>
              {setup ? (
                <>
                  <img src={setup.qrCodeDataUrl} alt="MFA QR code" className="mx-auto rounded-lg bg-white p-2" width={200} height={200} />
                  <p className="break-all text-center font-mono text-[11px] text-muted">{setup.secret}</p>
                </>
              ) : (
                <p className="text-sm text-muted">Generating…</p>
              )}
              <Field label="Verification code">
                <Input inputMode="numeric" autoComplete="one-time-code" maxLength={7} {...mfa.register('code', { required: true, pattern: /^\d{3}\s?\d{3}$/ })} />
              </Field>
              <Button type="submit" variant="primary" className="w-full" loading={mfa.formState.isSubmitting}>
                Enable MFA & continue
              </Button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense>
      <LoginInner />
    </Suspense>
  );
}

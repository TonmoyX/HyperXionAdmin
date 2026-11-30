'use client';
import { Suspense } from 'react';
import { SessionGate } from '@/lib/session';
import { Sidebar } from '@/components/Sidebar';
import { Topbar } from '@/components/Topbar';
import { Spinner } from '@/components/ui';

export default function ProtectedLayout({ children }: { children: React.ReactNode }) {
  return (
    <SessionGate
      fallback={
        <div className="flex min-h-screen items-center justify-center text-muted">
          <Spinner className="h-6 w-6" />
        </div>
      }
    >
      <Suspense fallback={null}>
        <Sidebar />
      </Suspense>
      <div className="lg:pl-64">
        <Topbar />
        <main className="px-5 py-6 lg:px-8">{children}</main>
      </div>
    </SessionGate>
  );
}

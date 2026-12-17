'use client';

import { Button } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';
import { APP_ROUTES } from '@/config/routes';
import { useAuth } from '@/context/auth-context';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';

export default function HomePage() {
  const { status } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (status === 'authenticated') {
      router.replace(APP_ROUTES.FEED);
    }
  }, [status, router]);

  if (status === 'loading' || status === 'authenticated') {
    return (
      <main className="flex min-h-screen items-center justify-center bg-surface-muted">
        <Spinner size="lg" label="Checking session..." />
      </main>
    );
  }

  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-surface-muted px-4 py-12">
      <div className="w-full max-w-md rounded-2xl border border-border bg-surface p-8 text-center shadow-sm">
        <div className="mx-auto mb-4 inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-tr from-amber-500 via-pink-500 to-indigo-600 text-2xl font-extrabold text-white shadow">
          I
        </div>
        <h1 className="text-2xl font-bold tracking-tight text-ink">Welcome to Innogram</h1>
        <p className="mt-2 text-sm text-ink-muted">
          Share photos and videos, follow friends, and chat in real time.
        </p>

        <div className="mt-6 flex flex-col gap-3">
          <Link href={APP_ROUTES.LOGIN}>
            <Button variant="primary" size="lg" fullWidth>
              Sign in
            </Button>
          </Link>
          <Link href={APP_ROUTES.SIGNUP}>
            <Button variant="outline" size="lg" fullWidth>
              Create an account
            </Button>
          </Link>
        </div>
      </div>
    </main>
  );
}

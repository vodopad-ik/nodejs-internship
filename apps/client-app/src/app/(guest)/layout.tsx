'use client';

import { Spinner } from '@/components/ui/spinner';
import { APP_ROUTES } from '@/config/routes';
import { useAuth } from '@/context/auth-context';
import { useRouter } from 'next/navigation';
import { useEffect, type ReactNode } from 'react';

export default function GuestLayout({ children }: { children: ReactNode }) {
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
        <Spinner size="lg" label="Loading..." />
      </main>
    );
  }

  return <>{children}</>;
}

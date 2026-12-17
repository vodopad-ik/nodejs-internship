'use client';

import { AppShell } from '@/components/layout/app-shell';
import { Spinner } from '@/components/ui/spinner';
import { APP_ROUTES } from '@/config/routes';
import { useAuth } from '@/context/auth-context';
import { useRouter } from 'next/navigation';
import { useEffect, type ReactNode } from 'react';

export default function ProtectedLayout({ children }: { children: ReactNode }) {
  const { status, account, logout } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (status === 'unauthenticated') {
      router.replace(APP_ROUTES.LOGIN);
    }
  }, [status, router]);

  if (status === 'loading' || status === 'unauthenticated' || !account) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-surface-muted">
        <Spinner size="lg" label="Verifying session..." />
      </main>
    );
  }

  const handleLogout = () => {
    void logout().then(() => {
      router.replace(APP_ROUTES.LOGIN);
    });
  };

  return (
    <AppShell
      user={{
        username: account.profile.username,
        displayName: account.profile.displayName,
        avatarUrl: account.profile.avatarUrl,
      }}
      onLogout={handleLogout}
    >
      {children}
    </AppShell>
  );
}

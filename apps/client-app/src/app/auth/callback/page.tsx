'use client';

import { AuthCard } from '@/components/auth/auth-card';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';
import { APP_ROUTES } from '@/config/routes';
import { useAuth } from '@/context/auth-context';
import { extractErrorMessage } from '@/lib/api/api-error';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';

export default function OAuthCallbackPage() {
  const { completeOAuthLogin } = useAuth();
  const router = useRouter();
  const hasProcessedRef = useRef(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    if (hasProcessedRef.current) {
      return;
    }
    hasProcessedRef.current = true;

    const rawHash = window.location.hash.startsWith('#')
      ? window.location.hash.slice(1)
      : window.location.hash;

    window.history.replaceState(null, '', window.location.pathname);

    const params = new URLSearchParams(rawHash);
    const accessToken = params.get('accessToken');
    const refreshToken = params.get('refreshToken');

    if (!accessToken || !refreshToken) {
      setErrorMessage('Missing OAuth session tokens. Please try signing in again.');
      return;
    }

    void completeOAuthLogin({ accessToken, refreshToken })
      .then(() => {
        router.replace(APP_ROUTES.FEED);
      })
      .catch((error) => {
        setErrorMessage(
          extractErrorMessage(error, 'Failed to finalize OAuth sign-in. Please try again.'),
        );
      });
  }, [completeOAuthLogin, router]);

  if (errorMessage) {
    return (
      <AuthCard title="Sign-in interrupted" subtitle="We could not complete your OAuth login.">
        <Alert variant="error" className="mb-5">
          {errorMessage}
        </Alert>
        <Link href={APP_ROUTES.LOGIN}>
          <Button variant="primary" size="lg" fullWidth>
            Back to sign in
          </Button>
        </Link>
      </AuthCard>
    );
  }

  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-3 bg-surface-muted px-4">
      <Spinner size="lg" label="Completing sign-in..." />
      <p className="text-sm font-medium text-ink-muted">Completing your sign-in...</p>
    </main>
  );
}

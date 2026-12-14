import { APP_ROUTES } from '@/config/routes';
import Link from 'next/link';
import type { ReactNode } from 'react';

export interface AuthCardProps {
  title: string;
  subtitle: string;
  children: ReactNode;
  footer?: ReactNode;
}

export function AuthCard({ title, subtitle, children, footer }: AuthCardProps) {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-surface-muted px-4 py-10">
      <div className="w-full max-w-md">
        <div className="rounded-2xl border border-border bg-surface p-7 shadow-sm sm:p-8">
          <div className="mb-6 text-center">
            <Link
              href={APP_ROUTES.HOME}
              aria-label="Innogram home"
              className="mx-auto mb-3 inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-tr from-amber-500 via-pink-500 to-indigo-600 text-xl font-extrabold text-white shadow-sm"
            >
              I
            </Link>
            <h1 className="text-2xl font-bold tracking-tight text-ink">{title}</h1>
            <p className="mt-1 text-sm text-ink-muted">{subtitle}</p>
          </div>

          {children}
        </div>

        {footer ? (
          <div className="mt-4 rounded-2xl border border-border bg-surface px-6 py-4 text-center text-sm text-ink-muted shadow-sm">
            {footer}
          </div>
        ) : null}
      </div>
    </main>
  );
}

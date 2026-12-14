'use client';

import { APP_ROUTES } from '@/config/routes';
import { Avatar } from '@/components/ui/avatar';
import { Bell, Home, LogOut, MessageCircle, Search, Settings, User } from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import type { ReactNode } from 'react';

export interface AppShellUser {
  username: string;
  displayName?: string | null;
  avatarUrl?: string | null;
}

export interface AppShellProps {
  children: ReactNode;
  user?: AppShellUser | null;
  onLogout?: () => void;
}

interface NavItem {
  href: string;
  label: string;
  icon: typeof Home;
}

const PRIMARY_NAV_ITEMS: NavItem[] = [
  { href: APP_ROUTES.FEED, label: 'Home', icon: Home },
  { href: APP_ROUTES.SEARCH, label: 'Search', icon: Search },
  { href: APP_ROUTES.CHATS, label: 'Messages', icon: MessageCircle },
  { href: APP_ROUTES.NOTIFICATIONS, label: 'Notifications', icon: Bell },
  { href: APP_ROUTES.PROFILE, label: 'Profile', icon: User },
  { href: APP_ROUTES.PROFILE_EDIT, label: 'Settings', icon: Settings },
];

export function AppShell({ children, user, onLogout }: AppShellProps) {
  const pathname = usePathname();

  const isActiveRoute = (href: string): boolean => {
    if (href === APP_ROUTES.PROFILE) {
      return pathname === APP_ROUTES.PROFILE || pathname.startsWith('/profile/');
    }
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  return (
    <div className="min-h-screen bg-surface-muted text-ink">
      {/* Desktop Sidebar */}
      <aside
        aria-label="Primary navigation"
        className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col justify-between border-r border-border bg-surface px-4 py-6 md:flex"
      >
        <div>
          <Link
            href={APP_ROUTES.FEED}
            className="mb-8 flex items-center gap-2.5 rounded-xl px-3 py-2"
          >
            <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-tr from-amber-500 via-pink-500 to-indigo-600 text-lg font-extrabold text-white shadow-sm">
              I
            </span>
            <span className="text-xl font-bold tracking-tight text-ink">Innogram</span>
          </Link>

          <nav className="flex flex-col gap-1">
            {PRIMARY_NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = isActiveRoute(item.href);

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={isActive ? 'page' : undefined}
                  className={`flex items-center gap-3.5 rounded-xl px-3.5 py-3 text-sm transition-colors ${
                    isActive
                      ? 'bg-surface-elevated font-bold text-ink'
                      : 'font-medium text-ink-muted hover:bg-surface-muted hover:text-ink'
                  }`}
                >
                  <Icon
                    aria-hidden="true"
                    className={`h-5 w-5 shrink-0 ${isActive ? 'stroke-[2.5px] text-ink' : ''}`}
                  />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>
        </div>

        {user ? (
          <div className="flex flex-col gap-2 border-t border-border pt-4">
            <Link
              href={APP_ROUTES.PROFILE}
              className="flex items-center gap-3 rounded-xl px-2.5 py-2 transition-colors hover:bg-surface-muted"
            >
              <Avatar
                src={user.avatarUrl}
                alt={`${user.username} avatar`}
                fallbackText={user.displayName || user.username}
                size="sm"
              />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold text-ink">
                  {user.displayName || user.username}
                </p>
                <p className="truncate text-xs text-ink-muted">@{user.username}</p>
              </div>
            </Link>

            {onLogout ? (
              <button
                type="button"
                onClick={onLogout}
                className="flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium text-danger transition-colors hover:bg-danger-subtle"
              >
                <LogOut aria-hidden="true" className="h-4 w-4 shrink-0" />
                <span>Sign out</span>
              </button>
            ) : null}
          </div>
        ) : null}
      </aside>

      {/* Mobile Top Bar */}
      <header className="sticky top-0 z-20 flex h-14 items-center justify-between border-b border-border bg-surface/95 px-4 backdrop-blur md:hidden">
        <Link href={APP_ROUTES.FEED} className="flex items-center gap-2">
          <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-gradient-to-tr from-amber-500 via-pink-500 to-indigo-600 text-sm font-extrabold text-white">
            I
          </span>
          <span className="text-lg font-bold tracking-tight text-ink">Innogram</span>
        </Link>

        {user && onLogout ? (
          <button
            type="button"
            onClick={onLogout}
            aria-label="Sign out"
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-ink-muted hover:bg-surface-elevated hover:text-danger"
          >
            <LogOut aria-hidden="true" className="h-4 w-4" />
          </button>
        ) : null}
      </header>

      {/* Main Content Area */}
      <main className="pb-20 md:pl-64 md:pb-8">
        <div className="mx-auto max-w-4xl px-4 py-6 sm:px-6 lg:px-8">{children}</div>
      </main>

      {/* Mobile Bottom Navigation */}
      <nav
        aria-label="Mobile navigation"
        className="fixed inset-x-0 bottom-0 z-30 flex h-16 items-center justify-around border-t border-border bg-surface px-2 md:hidden"
      >
        {PRIMARY_NAV_ITEMS.slice(0, 5).map((item) => {
          const Icon = item.icon;
          const isActive = isActiveRoute(item.href);

          return (
            <Link
              key={item.href}
              href={item.href}
              aria-label={item.label}
              aria-current={isActive ? 'page' : undefined}
              className={`inline-flex h-11 w-11 items-center justify-center rounded-xl transition-colors ${
                isActive ? 'bg-surface-elevated text-ink' : 'text-ink-muted hover:text-ink'
              }`}
            >
              <Icon
                aria-hidden="true"
                className={`h-5 w-5 ${isActive ? 'stroke-[2.5px]' : ''}`}
              />
            </Link>
          );
        })}
      </nav>
    </div>
  );
}

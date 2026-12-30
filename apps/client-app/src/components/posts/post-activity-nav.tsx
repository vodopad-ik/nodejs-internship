'use client';

import { APP_ROUTES } from '@/config/routes';
import { Archive, ArrowLeft, Heart, MessageCircle } from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

export interface PostActivityNavProps {
  showBackToProfile?: boolean;
}

const ACTIVITY_ITEMS = [
  { href: APP_ROUTES.POSTS_LIKED, label: 'Liked posts', icon: Heart },
  { href: APP_ROUTES.POSTS_COMMENTED, label: 'Commented posts', icon: MessageCircle },
  { href: APP_ROUTES.POSTS_ARCHIVED, label: 'Archived posts', icon: Archive },
] as const;

export function PostActivityNav({ showBackToProfile = false }: PostActivityNavProps) {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Post activity lists"
      className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-border bg-surface p-2.5 shadow-sm"
    >
      <div className="flex flex-wrap items-center gap-1.5">
        {ACTIVITY_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = pathname === item.href;

          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={isActive ? 'page' : undefined}
              className={`inline-flex min-h-[36px] touch-manipulation items-center gap-2 rounded-xl px-3 py-1.5 text-xs font-semibold transition-colors ${
                isActive
                  ? 'bg-surface-elevated text-ink shadow-sm'
                  : 'text-ink-muted hover:bg-surface-muted hover:text-ink'
              }`}
            >
              <Icon aria-hidden="true" className="h-3.5 w-3.5 shrink-0" />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </div>

      {showBackToProfile ? (
        <Link
          href={APP_ROUTES.PROFILE}
          className="inline-flex min-h-[36px] touch-manipulation items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold text-ink-muted transition-colors hover:bg-surface-muted hover:text-ink"
        >
          <ArrowLeft aria-hidden="true" className="h-3.5 w-3.5" />
          <span>Profile</span>
        </Link>
      ) : null}
    </nav>
  );
}

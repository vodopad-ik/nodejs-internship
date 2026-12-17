'use client';

import { Avatar } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { APP_ROUTES } from '@/config/routes';
import type { FollowRelationshipStatus, ProfileStats } from '@/types/profile.types';
import { Calendar, Globe, Lock, LogOut, Mail, Settings } from 'lucide-react';
import Link from 'next/link';

export interface ProfileHeaderCardProps {
  username: string;
  displayName: string | null;
  avatarUrl: string | null;
  bio: string | null;
  birthday: string | null;
  email?: string;
  isPublic: boolean;
  isOwnProfile: boolean;
  followStatus?: FollowRelationshipStatus;
  stats: ProfileStats;
  onSignOut?: () => void | Promise<void>;
}

function formatBirthDate(isoDate: string | null): string | null {
  if (!isoDate) {
    return null;
  }

  const parsed = new Date(`${isoDate}T00:00:00.000Z`);
  if (Number.isNaN(parsed.getTime())) {
    return null;
  }

  return new Intl.DateTimeFormat('en-US', {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(parsed);
}

export function ProfileHeaderCard({
  username,
  displayName,
  avatarUrl,
  bio,
  birthday,
  email,
  isPublic,
  isOwnProfile,
  followStatus = 'NONE',
  stats,
  onSignOut,
}: ProfileHeaderCardProps) {
  const formattedBirthday = formatBirthDate(birthday);

  return (
    <section
      aria-labelledby="profile-username-heading"
      className="rounded-2xl border border-border bg-surface p-6 shadow-sm sm:p-8"
    >
      <div className="flex flex-col items-center gap-6 sm:flex-row sm:items-start sm:gap-8">
        <Avatar
          src={avatarUrl}
          alt={`${username} avatar`}
          fallbackText={displayName || username}
          size="2xl"
          hasRing
        />

        <div className="min-w-0 flex-1 text-center sm:text-left">
          <div className="flex flex-col items-center justify-between gap-3 sm:flex-row">
            <div className="flex flex-wrap items-center justify-center gap-2.5 sm:justify-start">
              <h1
                id="profile-username-heading"
                className="truncate text-xl font-bold tracking-tight text-ink sm:text-2xl"
              >
                @{username}
              </h1>

              <span
                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium ${
                  isPublic ? 'bg-emerald-50 text-emerald-700' : 'bg-surface-elevated text-ink-muted'
                }`}
              >
                {isPublic ? (
                  <>
                    <Globe aria-hidden="true" className="h-3.5 w-3.5" />
                    <span>Public</span>
                  </>
                ) : (
                  <>
                    <Lock aria-hidden="true" className="h-3.5 w-3.5" />
                    <span>Private</span>
                  </>
                )}
              </span>

              {!isOwnProfile && followStatus !== 'NONE' ? (
                <span className="inline-flex items-center rounded-full bg-brand-subtle px-2.5 py-0.5 text-xs font-semibold text-brand">
                  {followStatus === 'ACCEPTED' ? 'Following' : 'Requested'}
                </span>
              ) : null}
            </div>

            {isOwnProfile ? (
              <div className="flex flex-wrap items-center justify-center gap-2">
                <Link href={APP_ROUTES.PROFILE_EDIT}>
                  <Button variant="outline" size="sm" leftIcon={<Settings className="h-4 w-4" />}>
                    Edit profile
                  </Button>
                </Link>

                {onSignOut ? (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    leftIcon={<LogOut className="h-4 w-4 text-danger" />}
                    onClick={() => {
                      void onSignOut();
                    }}
                    className="text-danger hover:bg-danger-subtle"
                  >
                    Sign out
                  </Button>
                ) : null}
              </div>
            ) : null}
          </div>

          <ul
            aria-label="Profile statistics"
            className="mt-5 flex items-center justify-center gap-6 border-y border-border py-3 sm:justify-start sm:gap-8 sm:border-none sm:py-0"
          >
            <li className="flex flex-col items-center sm:flex-row sm:gap-1.5">
              <span className="text-base font-bold text-ink">{stats.postsCount}</span>
              <span className="text-sm text-ink-muted">posts</span>
            </li>
            <li className="flex flex-col items-center sm:flex-row sm:gap-1.5">
              <span className="text-base font-bold text-ink">{stats.followersCount}</span>
              <span className="text-sm text-ink-muted">followers</span>
            </li>
            <li className="flex flex-col items-center sm:flex-row sm:gap-1.5">
              <span className="text-base font-bold text-ink">{stats.followingCount}</span>
              <span className="text-sm text-ink-muted">following</span>
            </li>
          </ul>

          <div className="mt-4 flex flex-col gap-1.5">
            {displayName ? <p className="text-sm font-bold text-ink">{displayName}</p> : null}

            {bio ? (
              <p className="whitespace-pre-line break-words text-sm text-ink">{bio}</p>
            ) : isOwnProfile ? (
              <p className="text-sm italic text-ink-subtle">
                No bio yet. Tell people about yourself.
              </p>
            ) : null}

            <div className="mt-1 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-xs text-ink-muted sm:justify-start">
              {formattedBirthday ? (
                <span className="inline-flex items-center gap-1.5">
                  <Calendar aria-hidden="true" className="h-3.5 w-3.5" />
                  <span>Born {formattedBirthday}</span>
                </span>
              ) : null}

              {isOwnProfile && email ? (
                <span className="inline-flex items-center gap-1.5">
                  <Mail aria-hidden="true" className="h-3.5 w-3.5" />
                  <span>{email}</span>
                </span>
              ) : null}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

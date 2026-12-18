'use client';

import { ProfileHeaderCard } from '@/components/profile/profile-header-card';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';
import { APP_ROUTES } from '@/config/routes';
import { useAuth } from '@/context/auth-context';
import { extractErrorMessage } from '@/lib/api/api-error';
import { profilesApi } from '@/lib/api/profiles.api';
import type { PublicProfileData } from '@/types/profile.types';
import { Grid, Lock } from 'lucide-react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';

export default function UserProfileByUsernamePage() {
  const params = useParams<{ username: string }>();
  const rawUsername = typeof params.username === 'string' ? params.username : '';
  const username = decodeURIComponent(rawUsername);

  const { account, logout } = useAuth();
  const router = useRouter();

  const [profileData, setProfileData] = useState<PublicProfileData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!username) {
      setErrorMessage('Profile username is missing.');
      setIsLoading(false);
      return;
    }

    let isCancelled = false;

    const loadProfile = async () => {
      setIsLoading(true);
      setErrorMessage(null);

      try {
        const data = await profilesApi.getByUsername(username);
        if (!isCancelled) {
          setProfileData(data);
        }
      } catch (error) {
        if (!isCancelled) {
          setErrorMessage(extractErrorMessage(error, 'Failed to load user profile.'));
        }
      } finally {
        if (!isCancelled) {
          setIsLoading(false);
        }
      }
    };

    void loadProfile();

    return () => {
      isCancelled = true;
    };
  }, [username]);

  const handleSignOut = async () => {
    await logout();
    router.replace(APP_ROUTES.LOGIN);
  };

  if (isLoading) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center">
        <Spinner size="lg" label="Loading profile..." />
      </div>
    );
  }

  if (errorMessage || !profileData) {
    return (
      <div className="mx-auto flex max-w-md flex-col gap-4 py-8">
        <Alert variant="error" title="Profile unavailable">
          {errorMessage || 'We could not find this profile.'}
        </Alert>
        <Link href={APP_ROUTES.FEED}>
          <Button variant="outline" size="md" fullWidth>
            Back to home
          </Button>
        </Link>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <ProfileHeaderCard
        username={profileData.username}
        displayName={profileData.displayName}
        avatarUrl={profileData.avatarUrl}
        bio={profileData.bio}
        birthday={profileData.birthday}
        email={profileData.isOwnProfile ? account?.user.email : undefined}
        isPublic={profileData.isPublic}
        isOwnProfile={profileData.isOwnProfile}
        followStatus={profileData.followStatus}
        stats={profileData.stats}
        onSignOut={profileData.isOwnProfile ? handleSignOut : undefined}
      />

      {profileData.canViewContent ? (
        <section aria-labelledby="user-posts-heading" className="flex flex-col gap-4">
          <div className="flex items-center justify-center gap-2 border-b border-border pb-3">
            <Grid aria-hidden="true" className="h-4 w-4 text-ink" />
            <h2
              id="user-posts-heading"
              className="text-xs font-bold uppercase tracking-wider text-ink"
            >
              Posts
            </h2>
          </div>

          <div className="rounded-2xl border border-dashed border-border-strong bg-surface p-12 text-center">
            <p className="text-base font-semibold text-ink">
              {profileData.stats.postsCount > 0
                ? `${profileData.stats.postsCount} published posts`
                : 'No posts yet'}
            </p>
            <p className="mt-1 text-sm text-ink-muted">
              Shared photos and videos from @{profileData.username} appear here.
            </p>
          </div>
        </section>
      ) : (
        <section
          aria-labelledby="private-profile-heading"
          className="rounded-2xl border border-border bg-surface p-12 text-center shadow-sm"
        >
          <div className="mx-auto mb-3 inline-flex h-12 w-12 items-center justify-center rounded-full border border-border-strong text-ink">
            <Lock aria-hidden="true" className="h-5 w-5" />
          </div>
          <h2 id="private-profile-heading" className="text-base font-bold text-ink">
            This account is private
          </h2>
          <p className="mt-1 text-sm text-ink-muted">
            Follow @{profileData.username} to see their photos and videos.
          </p>
        </section>
      )}
    </div>
  );
}

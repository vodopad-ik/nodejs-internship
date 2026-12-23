'use client';

import { ProfileHeaderCard } from '@/components/profile/profile-header-card';
import { APP_ROUTES } from '@/config/routes';
import { useAuth } from '@/context/auth-context';
import { Grid } from 'lucide-react';
import { useRouter } from 'next/navigation';

export default function MyProfilePage() {
  const { account, logout } = useAuth();
  const router = useRouter();

  if (!account) {
    return null;
  }

  const { user, profile, stats } = account;

  const handleSignOut = async () => {
    await logout();
    router.replace(APP_ROUTES.LOGIN);
  };

  return (
    <div className="flex flex-col gap-6">
      <ProfileHeaderCard
        username={profile.username}
        displayName={profile.displayName}
        avatarUrl={profile.avatarUrl}
        bio={profile.bio}
        birthday={profile.birthday}
        email={user.email}
        isPublic={profile.isPublic}
        isOwnProfile
        stats={stats}
        onSignOut={handleSignOut}
      />

      <section aria-labelledby="profile-posts-heading" className="flex flex-col gap-4">
        <div className="flex items-center justify-center gap-2 border-b border-border pb-3">
          <Grid aria-hidden="true" className="h-4 w-4 text-ink" />
          <h2
            id="profile-posts-heading"
            className="text-xs font-bold uppercase tracking-wider text-ink"
          >
            Posts
          </h2>
        </div>

        <div className="rounded-2xl border border-dashed border-border-strong bg-surface p-12 text-center">
          <p className="text-base font-semibold text-ink">
            {stats.postsCount > 0 ? `${stats.postsCount} published posts` : 'No posts yet'}
          </p>
          <p className="mt-1 text-sm text-ink-muted">
            Photos and videos you share on Innogram will appear here.
          </p>
        </div>
      </section>
    </div>
  );
}

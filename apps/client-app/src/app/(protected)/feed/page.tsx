'use client';

import { PostFormModal } from '@/components/posts/post-form-modal';
import { Alert } from '@/components/ui/alert';
import { Avatar } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { APP_ROUTES } from '@/config/routes';
import { useAuth } from '@/context/auth-context';
import { useAccountStatsSync } from '@/hooks/use-account-stats-sync';
import { Plus } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';

export default function FeedPage() {
  const { account } = useAuth();
  const syncAccountStats = useAccountStatsSync();
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [hasCreatedPost, setHasCreatedPost] = useState(false);

  if (!account) {
    return null;
  }

  const { profile, stats } = account;

  const handlePostCreated = () => {
    setHasCreatedPost(true);
    void syncAccountStats();
  };

  return (
    <section aria-labelledby="feed-heading" className="flex flex-col gap-6">
      <div className="flex flex-col items-start justify-between gap-4 rounded-2xl border border-border bg-surface p-6 shadow-sm sm:flex-row sm:items-center">
        <div className="flex items-center gap-4">
          <Avatar
            src={profile.avatarUrl}
            alt={`${profile.username} avatar`}
            fallbackText={profile.displayName || profile.username}
            size="lg"
            hasRing
          />
          <div>
            <h1 id="feed-heading" className="text-lg font-bold text-ink">
              Welcome, {profile.displayName || profile.username}
            </h1>
            <p className="text-sm text-ink-muted">@{profile.username}</p>
            <p className="mt-1 text-xs text-ink-muted">
              {stats.postsCount} posts · {stats.followersCount} followers · {stats.followingCount}{' '}
              following
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="primary"
            size="sm"
            leftIcon={<Plus className="h-4 w-4" />}
            onClick={() => setIsCreateModalOpen(true)}
          >
            Create post
          </Button>
          <Link href={APP_ROUTES.PROFILE}>
            <Button variant="outline" size="sm">
              View profile
            </Button>
          </Link>
        </div>
      </div>

      {hasCreatedPost ? (
        <Alert variant="success" title="Post published">
          Your post is now live on your{' '}
          <Link href={APP_ROUTES.PROFILE} className="font-semibold underline">
            profile
          </Link>
          .
        </Alert>
      ) : null}

      <div className="rounded-2xl border border-dashed border-border-strong bg-surface p-10 text-center">
        <p className="text-base font-semibold text-ink">Your feed is ready</p>
        <p className="mt-1 text-sm text-ink-muted">
          Follow creators and share posts to see updates here.
        </p>
      </div>

      <PostFormModal
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
        onSaved={handlePostCreated}
      />
    </section>
  );
}

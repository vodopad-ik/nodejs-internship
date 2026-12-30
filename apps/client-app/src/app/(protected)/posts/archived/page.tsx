'use client';

import { ArchivePostDialog } from '@/components/posts/archive-post-dialog';
import { DeletePostDialog } from '@/components/posts/delete-post-dialog';
import { ManageablePostTile } from '@/components/posts/manageable-post-tile';
import { PostActivityNav } from '@/components/posts/post-activity-nav';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';
import { APP_ROUTES } from '@/config/routes';
import { isVideoAsset } from '@/constants/media.constants';
import { useAuth } from '@/context/auth-context';
import { useAccountStatsSync } from '@/hooks/use-account-stats-sync';
import { extractErrorMessage } from '@/lib/api/api-error';
import { postsApi } from '@/lib/api/posts.api';
import type { PostItem, PostMediaFilter } from '@/types/post.types';
import { Film, Image as ImageIcon, Layers, RefreshCw } from 'lucide-react';
import Link from 'next/link';
import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';

const MEDIA_FILTER_OPTIONS: ReadonlyArray<{
  value: PostMediaFilter;
  label: string;
  icon: typeof Layers;
}> = [
  { value: 'all', label: 'All', icon: Layers },
  { value: 'image', label: 'Photos', icon: ImageIcon },
  { value: 'video', label: 'Videos', icon: Film },
];

function postMatchesMediaFilter(post: PostItem, filter: PostMediaFilter): boolean {
  if (filter === 'all') {
    return true;
  }
  return post.postAssets.some((relation) => {
    const isVideo = isVideoAsset(relation.asset.fileType, relation.asset.filePath);
    return filter === 'video' ? isVideo : !isVideo;
  });
}

export default function ArchivedPostsPage() {
  const headingId = useId();
  const { account } = useAuth();
  const syncAccountStats = useAccountStatsSync();

  const [posts, setPosts] = useState<PostItem[]>([]);
  const [mediaFilter, setMediaFilter] = useState<PostMediaFilter>('all');
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [restoringPost, setRestoringPost] = useState<PostItem | null>(null);
  const [deletingPost, setDeletingPost] = useState<PostItem | null>(null);

  const requestIdRef = useRef(0);
  const currentProfileId = account?.profile.id ?? null;

  const loadArchivedPosts = useCallback(async () => {
    const currentRequestId = ++requestIdRef.current;
    setIsLoading(true);
    setLoadError(null);

    try {
      const items = await postsApi.getMyArchivedPosts();
      if (currentRequestId !== requestIdRef.current) {
        return;
      }
      setPosts(items);
    } catch (error) {
      if (currentRequestId !== requestIdRef.current) {
        return;
      }
      setLoadError(extractErrorMessage(error, 'Failed to load your archived posts.'));
    } finally {
      if (currentRequestId === requestIdRef.current) {
        setIsLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    if (!currentProfileId) {
      return;
    }

    void loadArchivedPosts();

    return () => {
      requestIdRef.current += 1;
    };
  }, [currentProfileId, loadArchivedPosts]);

  const filteredPosts = useMemo(
    () => posts.filter((post) => postMatchesMediaFilter(post, mediaFilter)),
    [mediaFilter, posts],
  );

  if (!account) {
    return null;
  }

  const handlePostRestored = (updatedPost: PostItem) => {
    if (!updatedPost.isArchived) {
      setPosts((prev) => prev.filter((item) => item.id !== updatedPost.id));
    }
    void syncAccountStats();
  };

  const handlePostDeleted = (postId: string) => {
    setPosts((prev) => prev.filter((item) => item.id !== postId));
    void syncAccountStats();
  };

  return (
    <section aria-labelledby={headingId} className="flex flex-col gap-5">
      <PostActivityNav showBackToProfile />

      <div className="flex flex-col items-start justify-between gap-3 rounded-2xl border border-border bg-surface p-5 shadow-sm sm:flex-row sm:items-center">
        <div>
          <h1 id={headingId} className="text-lg font-bold text-ink">
            Archived posts ({posts.length})
          </h1>
          <p className="mt-0.5 text-sm text-ink-muted">
            Only visible to you. Restore a post at any time to make it visible again.
          </p>
        </div>

        <Button
          type="button"
          variant="ghost"
          size="sm"
          aria-label="Refresh archived posts"
          disabled={isLoading}
          onClick={() => void loadArchivedPosts()}
          leftIcon={<RefreshCw className={`h-4 w-4 ${isLoading ? 'animate-spin' : ''}`} />}
        >
          Refresh
        </Button>
      </div>

      {posts.length > 0 ? (
        <div
          role="group"
          aria-label="Filter archived posts by media type"
          className="inline-flex w-fit flex-wrap items-center gap-1 rounded-xl border border-border bg-surface p-1 shadow-sm"
        >
          {MEDIA_FILTER_OPTIONS.map((option) => {
            const Icon = option.icon;
            const isSelected = mediaFilter === option.value;

            return (
              <button
                key={option.value}
                type="button"
                aria-pressed={isSelected}
                onClick={() => setMediaFilter(option.value)}
                className={`inline-flex min-h-[34px] touch-manipulation items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                  isSelected ? 'bg-surface-elevated text-ink' : 'text-ink-muted hover:text-ink'
                }`}
              >
                <Icon aria-hidden="true" className="h-3.5 w-3.5" />
                <span>{option.label}</span>
              </button>
            );
          })}
        </div>
      ) : null}

      {loadError ? (
        <Alert variant="error" title="Could not load archived posts">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <span>{loadError}</span>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => void loadArchivedPosts()}
            >
              Try again
            </Button>
          </div>
        </Alert>
      ) : isLoading ? (
        <div className="flex min-h-[220px] items-center justify-center rounded-2xl border border-border bg-surface">
          <Spinner size="md" label="Loading archived posts..." />
        </div>
      ) : posts.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border-strong bg-surface p-12 text-center">
          <p className="text-base font-semibold text-ink">No archived posts</p>
          <p className="mt-1 text-sm text-ink-muted">
            Posts you archive are hidden from feeds and other users, and appear here.
          </p>
          <div className="mt-5">
            <Link href={APP_ROUTES.PROFILE}>
              <Button variant="outline" size="sm">
                Back to profile
              </Button>
            </Link>
          </div>
        </div>
      ) : filteredPosts.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border-strong bg-surface p-10 text-center">
          <p className="text-base font-semibold text-ink">No matching archived posts</p>
          <p className="mt-1 text-sm text-ink-muted">
            None of your archived posts contain {mediaFilter === 'image' ? 'photos' : 'videos'}.
          </p>
          <div className="mt-4">
            <Button type="button" variant="outline" size="sm" onClick={() => setMediaFilter('all')}>
              Show all archived posts
            </Button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filteredPosts.map((post) => (
            <ManageablePostTile
              key={post.id}
              post={post}
              onToggleArchive={setRestoringPost}
              onDelete={setDeletingPost}
            />
          ))}
        </div>
      )}

      <ArchivePostDialog
        post={restoringPost}
        onClose={() => setRestoringPost(null)}
        onUpdated={handlePostRestored}
      />

      <DeletePostDialog
        post={deletingPost}
        onClose={() => setDeletingPost(null)}
        onDeleted={handlePostDeleted}
      />
    </section>
  );
}

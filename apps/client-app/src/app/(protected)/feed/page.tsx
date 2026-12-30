'use client';

import { LoadMoreFooter } from '@/components/posts/load-more-footer';
import { PostCard } from '@/components/posts/post-card';
import { PostCardSkeleton } from '@/components/posts/post-card-skeleton';
import {
  DEFAULT_POST_FILTER_VALUE,
  PostFilterBar,
  type PostFilterBarValue,
} from '@/components/posts/post-filter-bar';
import { PostFormModal } from '@/components/posts/post-form-modal';
import { Alert } from '@/components/ui/alert';
import { Avatar } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { APP_ROUTES } from '@/config/routes';
import { useAuth } from '@/context/auth-context';
import { useAccountStatsSync } from '@/hooks/use-account-stats-sync';
import { extractErrorMessage } from '@/lib/api/api-error';
import { postsApi } from '@/lib/api/posts.api';
import type { PaginatedMeta } from '@/types/pagination.types';
import type { PostItem } from '@/types/post.types';
import { Plus, RefreshCw } from 'lucide-react';
import Link from 'next/link';
import { useCallback, useEffect, useRef, useState } from 'react';

const FEED_PAGE_LIMIT = 10;

export default function FeedPage() {
  const { account } = useAuth();
  const syncAccountStats = useAccountStatsSync();

  const [filters, setFilters] = useState<PostFilterBarValue>(DEFAULT_POST_FILTER_VALUE);
  const [posts, setPosts] = useState<PostItem[]>([]);
  const [meta, setMeta] = useState<PaginatedMeta | null>(null);
  const [isInitialLoading, setIsInitialLoading] = useState(true);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [loadMoreError, setLoadMoreError] = useState<string | null>(null);

  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [hasCreatedPost, setHasCreatedPost] = useState(false);

  const requestIdRef = useRef(0);
  const currentProfileId = account?.profile.id ?? null;

  const loadFeedPage = useCallback(
    async (page: number, activeFilters: PostFilterBarValue, append: boolean) => {
      const currentRequestId = ++requestIdRef.current;

      if (append) {
        setIsLoadingMore(true);
        setLoadMoreError(null);
      } else {
        setIsInitialLoading(true);
        setIsLoadingMore(false);
        setLoadError(null);
        setLoadMoreError(null);
      }

      try {
        const response = await postsApi.getFeed({
          page,
          limit: FEED_PAGE_LIMIT,
          sortBy: activeFilters.sortBy,
          sortOrder: activeFilters.sortOrder,
          mediaType: activeFilters.mediaType,
        });

        if (currentRequestId !== requestIdRef.current) {
          return;
        }

        setMeta(response.meta);
        setPosts((prev) => {
          if (!append) {
            return response.items;
          }
          const existingIds = new Set(prev.map((post) => post.id));
          const uniqueNext = response.items.filter((post) => !existingIds.has(post.id));
          return [...prev, ...uniqueNext];
        });
      } catch (error) {
        if (currentRequestId !== requestIdRef.current) {
          return;
        }
        const message = extractErrorMessage(error, 'Failed to load your feed.');
        if (append) {
          setLoadMoreError(message);
        } else {
          setLoadError(message);
        }
      } finally {
        if (currentRequestId === requestIdRef.current) {
          setIsInitialLoading(false);
          setIsLoadingMore(false);
        }
      }
    },
    [],
  );

  useEffect(() => {
    if (!currentProfileId) {
      return;
    }

    void loadFeedPage(1, filters, false);

    return () => {
      requestIdRef.current += 1;
    };
  }, [currentProfileId, filters, loadFeedPage]);

  if (!account) {
    return null;
  }

  const { profile, stats } = account;

  const handlePostCreated = () => {
    setHasCreatedPost(true);
    void syncAccountStats();
  };

  const handlePostUpdated = (updatedPost: PostItem) => {
    setPosts((prev) => prev.map((item) => (item.id === updatedPost.id ? updatedPost : item)));
  };

  const handleRefresh = () => {
    void loadFeedPage(1, filters, false);
  };

  const handleLoadMore = () => {
    if (!meta?.hasNextPage || isLoadingMore) {
      return;
    }
    void loadFeedPage(meta.page + 1, filters, true);
  };

  const isFilteredByMedia = filters.mediaType !== 'all';

  return (
    <section aria-labelledby="feed-heading" className="mx-auto flex max-w-2xl flex-col gap-5">
      {/* Compact Feed Header */}
      <div className="flex flex-col items-start justify-between gap-4 rounded-2xl border border-border bg-surface p-5 shadow-sm sm:flex-row sm:items-center">
        <div className="flex min-w-0 items-center gap-3.5">
          <Link
            href={APP_ROUTES.PROFILE}
            aria-label="Open your profile"
            className="shrink-0 rounded-full"
          >
            <Avatar
              src={profile.avatarUrl}
              alt={`${profile.username} avatar`}
              fallbackText={profile.displayName || profile.username}
              size="md"
              hasRing
            />
          </Link>
          <div className="min-w-0">
            <h1 id="feed-heading" className="truncate text-lg font-bold text-ink">
              Feed
            </h1>
            <p className="truncate text-xs text-ink-muted">
              @{profile.username} · {stats.postsCount} posts · {stats.followersCount} followers ·{' '}
              {stats.followingCount} following
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            aria-label="Refresh feed"
            disabled={isInitialLoading}
            onClick={handleRefresh}
            leftIcon={<RefreshCw className={`h-4 w-4 ${isInitialLoading ? 'animate-spin' : ''}`} />}
          >
            Refresh
          </Button>
          <Button
            type="button"
            variant="primary"
            size="sm"
            leftIcon={<Plus className="h-4 w-4" />}
            onClick={() => setIsCreateModalOpen(true)}
          >
            Create post
          </Button>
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

      {/* Sort & Media Filter Bar */}
      <PostFilterBar
        value={filters}
        onChange={setFilters}
        disabled={isInitialLoading || isLoadingMore}
      />

      {/* Feed Content */}
      {isInitialLoading ? (
        <div role="status" aria-label="Loading feed posts" className="flex flex-col gap-5">
          <PostCardSkeleton />
          <PostCardSkeleton />
        </div>
      ) : loadError ? (
        <div className="flex flex-col gap-3">
          <Alert variant="error" title="Could not load feed">
            {loadError}
          </Alert>
          <div>
            <Button type="button" variant="outline" size="sm" onClick={handleRefresh}>
              Try again
            </Button>
          </div>
        </div>
      ) : posts.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border-strong bg-surface p-10 text-center">
          {isFilteredByMedia ? (
            <>
              <p className="text-base font-semibold text-ink">No matching posts</p>
              <p className="mt-1 text-sm text-ink-muted">
                No {filters.mediaType === 'image' ? 'photo' : 'video'} posts were found in your
                feed.
              </p>
              <div className="mt-4">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setFilters({ ...filters, mediaType: 'all' })}
                >
                  Show all media
                </Button>
              </div>
            </>
          ) : (
            <>
              <p className="text-base font-semibold text-ink">Your feed is empty</p>
              <p className="mt-1 text-sm text-ink-muted">
                Posts from people you follow appear here. Follow creators or share your own update.
              </p>
              <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
                <Button
                  type="button"
                  variant="primary"
                  size="sm"
                  leftIcon={<Plus className="h-4 w-4" />}
                  onClick={() => setIsCreateModalOpen(true)}
                >
                  Create post
                </Button>
                <Link href={APP_ROUTES.SEARCH}>
                  <Button variant="outline" size="sm">
                    Search posts
                  </Button>
                </Link>
                <Link href={APP_ROUTES.PROFILE}>
                  <Button variant="ghost" size="sm">
                    View profile
                  </Button>
                </Link>
              </div>
            </>
          )}
        </div>
      ) : (
        <div className="flex flex-col gap-5">
          {posts.map((post, index) => (
            <PostCard
              key={post.id}
              post={post}
              onPostUpdated={handlePostUpdated}
              isPriority={index === 0}
              isOwnPost={post.profileId === profile.id}
            />
          ))}

          <LoadMoreFooter
            loadedCount={posts.length}
            meta={meta}
            isLoadingMore={isLoadingMore}
            errorMessage={loadMoreError}
            onLoadMore={handleLoadMore}
          />
        </div>
      )}

      <PostFormModal
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
        onSaved={handlePostCreated}
      />
    </section>
  );
}

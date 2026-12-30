'use client';

import { ArchivePostDialog } from '@/components/posts/archive-post-dialog';
import { DeletePostDialog } from '@/components/posts/delete-post-dialog';
import { LoadMoreFooter } from '@/components/posts/load-more-footer';
import { PostActivityNav } from '@/components/posts/post-activity-nav';
import { PostCard } from '@/components/posts/post-card';
import { PostCardSkeleton } from '@/components/posts/post-card-skeleton';
import {
  DEFAULT_POST_FILTER_VALUE,
  PostFilterBar,
  type PostFilterBarValue,
} from '@/components/posts/post-filter-bar';
import { PostFormModal } from '@/components/posts/post-form-modal';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { APP_ROUTES } from '@/config/routes';
import { useAuth } from '@/context/auth-context';
import { useAccountStatsSync } from '@/hooks/use-account-stats-sync';
import { extractErrorMessage } from '@/lib/api/api-error';
import type { PaginatedMeta, PaginatedResponse } from '@/types/pagination.types';
import type { PostFilterParams, PostItem, PostMediaFilter } from '@/types/post.types';
import { RefreshCw } from 'lucide-react';
import Link from 'next/link';
import { useCallback, useEffect, useId, useRef, useState } from 'react';

const PAGE_LIMIT = 10;

export interface PaginatedPostCollectionProps {
  heading: string;
  description: string;
  emptyTitle: string;
  emptyDescription: string;
  emptyFilteredDescription: (mediaType: Exclude<PostMediaFilter, 'all'>) => string;
  loadErrorFallback: string;
  fetchPage: (params: PostFilterParams) => Promise<PaginatedResponse<PostItem>>;
  defaultFilterValue?: PostFilterBarValue;
  defaultSortLabel?: string;
}

export function PaginatedPostCollection({
  heading,
  description,
  emptyTitle,
  emptyDescription,
  emptyFilteredDescription,
  loadErrorFallback,
  fetchPage,
  defaultFilterValue = DEFAULT_POST_FILTER_VALUE,
  defaultSortLabel,
}: PaginatedPostCollectionProps) {
  const headingId = useId();
  const { account } = useAuth();
  const syncAccountStats = useAccountStatsSync();

  const [filters, setFilters] = useState<PostFilterBarValue>(defaultFilterValue);
  const [posts, setPosts] = useState<PostItem[]>([]);
  const [meta, setMeta] = useState<PaginatedMeta | null>(null);
  const [isInitialLoading, setIsInitialLoading] = useState(true);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [loadMoreError, setLoadMoreError] = useState<string | null>(null);

  const [editingPost, setEditingPost] = useState<PostItem | null>(null);
  const [archivingPost, setArchivingPost] = useState<PostItem | null>(null);
  const [deletingPost, setDeletingPost] = useState<PostItem | null>(null);

  const requestIdRef = useRef(0);
  const currentProfileId = account?.profile.id ?? null;

  const loadPage = useCallback(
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
        const response = await fetchPage({
          page,
          limit: PAGE_LIMIT,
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
        const message = extractErrorMessage(error, loadErrorFallback);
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
    [fetchPage, loadErrorFallback],
  );

  useEffect(() => {
    if (!currentProfileId) {
      return;
    }

    void loadPage(1, filters, false);

    return () => {
      requestIdRef.current += 1;
    };
  }, [currentProfileId, filters, loadPage]);

  if (!account) {
    return null;
  }

  const handleRefresh = () => {
    void loadPage(1, filters, false);
  };

  const handleLoadMore = () => {
    if (!meta?.hasNextPage || isLoadingMore) {
      return;
    }
    void loadPage(meta.page + 1, filters, true);
  };

  const handlePostUpdated = (updatedPost: PostItem) => {
    setPosts((prev) => prev.map((item) => (item.id === updatedPost.id ? updatedPost : item)));
  };

  const handlePostArchived = (updatedPost: PostItem) => {
    if (updatedPost.isArchived) {
      setPosts((prev) => prev.filter((item) => item.id !== updatedPost.id));
      setMeta((prev) => (prev ? { ...prev, total: Math.max(0, prev.total - 1) } : prev));
    } else {
      handlePostUpdated(updatedPost);
    }
    void syncAccountStats();
  };

  const handlePostDeleted = (postId: string) => {
    setPosts((prev) => prev.filter((item) => item.id !== postId));
    setMeta((prev) => (prev ? { ...prev, total: Math.max(0, prev.total - 1) } : prev));
    void syncAccountStats();
  };

  const activeMediaFilter = filters.mediaType !== 'all' ? filters.mediaType : null;

  return (
    <section aria-labelledby={headingId} className="mx-auto flex max-w-2xl flex-col gap-5">
      <PostActivityNav showBackToProfile />

      <div className="flex flex-col items-start justify-between gap-3 rounded-2xl border border-border bg-surface p-5 shadow-sm sm:flex-row sm:items-center">
        <div>
          <h1 id={headingId} className="text-lg font-bold text-ink">
            {heading}
          </h1>
          <p className="mt-0.5 text-sm text-ink-muted">{description}</p>
        </div>

        <Button
          type="button"
          variant="ghost"
          size="sm"
          aria-label={`Refresh ${heading.toLowerCase()}`}
          disabled={isInitialLoading}
          onClick={handleRefresh}
          leftIcon={<RefreshCw className={`h-4 w-4 ${isInitialLoading ? 'animate-spin' : ''}`} />}
        >
          Refresh
        </Button>
      </div>

      <PostFilterBar
        value={filters}
        onChange={setFilters}
        defaultValue={defaultFilterValue}
        defaultSortLabel={defaultSortLabel}
        disabled={isInitialLoading || isLoadingMore}
      />

      {isInitialLoading ? (
        <div
          role="status"
          aria-label={`Loading ${heading.toLowerCase()}`}
          className="flex flex-col gap-5"
        >
          <PostCardSkeleton />
          <PostCardSkeleton />
        </div>
      ) : loadError ? (
        <div className="flex flex-col gap-3">
          <Alert variant="error" title={`Could not load ${heading.toLowerCase()}`}>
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
          {activeMediaFilter ? (
            <>
              <p className="text-base font-semibold text-ink">No matching posts</p>
              <p className="mt-1 text-sm text-ink-muted">
                {emptyFilteredDescription(activeMediaFilter)}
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
              <p className="text-base font-semibold text-ink">{emptyTitle}</p>
              <p className="mt-1 text-sm text-ink-muted">{emptyDescription}</p>
              <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
                <Link href={APP_ROUTES.FEED}>
                  <Button variant="primary" size="sm">
                    Explore feed
                  </Button>
                </Link>
                <Link href={APP_ROUTES.SEARCH}>
                  <Button variant="outline" size="sm">
                    Search posts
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
              isOwnPost={post.profileId === account.profile.id}
              onEdit={setEditingPost}
              onToggleArchive={setArchivingPost}
              onDelete={setDeletingPost}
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
        isOpen={Boolean(editingPost)}
        initialPost={editingPost}
        onClose={() => setEditingPost(null)}
        onSaved={handlePostUpdated}
      />

      <ArchivePostDialog
        post={archivingPost}
        onClose={() => setArchivingPost(null)}
        onUpdated={handlePostArchived}
      />

      <DeletePostDialog
        post={deletingPost}
        onClose={() => setDeletingPost(null)}
        onDeleted={handlePostDeleted}
      />
    </section>
  );
}

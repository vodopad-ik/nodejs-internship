'use client';

import { ArchivePostDialog } from '@/components/posts/archive-post-dialog';
import { DeletePostDialog } from '@/components/posts/delete-post-dialog';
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
import { Button } from '@/components/ui/button';
import { APP_ROUTES } from '@/config/routes';
import { useAuth } from '@/context/auth-context';
import { useAccountStatsSync } from '@/hooks/use-account-stats-sync';
import { extractErrorMessage } from '@/lib/api/api-error';
import { postsApi } from '@/lib/api/posts.api';
import type { PaginatedMeta } from '@/types/pagination.types';
import type { PostItem } from '@/types/post.types';
import { Search as SearchIcon, X } from 'lucide-react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useCallback, useEffect, useId, useRef, useState, type FormEvent } from 'react';

const SEARCH_PAGE_LIMIT = 10;
const LIVE_SEARCH_DEBOUNCE_MS = 400;
const LIVE_SEARCH_MIN_CHARS = 2;

function buildSearchHref(query: string): string {
  const trimmed = query.trim();
  if (!trimmed) {
    return APP_ROUTES.SEARCH;
  }
  return `${APP_ROUTES.SEARCH}?q=${encodeURIComponent(trimmed)}`;
}

function SearchPostsContent() {
  const searchInputId = useId();
  const validationErrorId = useId();
  const headingId = useId();
  const router = useRouter();
  const searchParams = useSearchParams();
  const { account } = useAuth();
  const syncAccountStats = useAccountStatsSync();

  const urlQuery = (searchParams.get('q') ?? '').trim();

  const [inputValue, setInputValue] = useState(urlQuery);
  const [activeQuery, setActiveQuery] = useState(urlQuery);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [filters, setFilters] = useState<PostFilterBarValue>(DEFAULT_POST_FILTER_VALUE);

  const [posts, setPosts] = useState<PostItem[]>([]);
  const [meta, setMeta] = useState<PaginatedMeta | null>(null);
  const [isSearching, setIsSearching] = useState(Boolean(urlQuery));
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [loadMoreError, setLoadMoreError] = useState<string | null>(null);
  const [resultsAnnouncement, setResultsAnnouncement] = useState('');

  const [editingPost, setEditingPost] = useState<PostItem | null>(null);
  const [archivingPost, setArchivingPost] = useState<PostItem | null>(null);
  const [deletingPost, setDeletingPost] = useState<PostItem | null>(null);

  const inputRef = useRef<HTMLInputElement | null>(null);
  const requestIdRef = useRef(0);
  const debounceTimerRef = useRef<number | null>(null);
  const lastSyncedUrlQueryRef = useRef(urlQuery);
  const currentProfileId = account?.profile.id ?? null;

  useEffect(() => {
    if (urlQuery === lastSyncedUrlQueryRef.current) {
      return;
    }
    lastSyncedUrlQueryRef.current = urlQuery;
    setInputValue(urlQuery);
    setActiveQuery(urlQuery);
    if (!urlQuery) {
      setPosts([]);
      setMeta(null);
      setLoadError(null);
      setLoadMoreError(null);
      setIsSearching(false);
      setResultsAnnouncement('');
    }
  }, [urlQuery]);

  const executeSearchPage = useCallback(
    async (query: string, page: number, activeFilters: PostFilterBarValue, append: boolean) => {
      const trimmed = query.trim();
      if (!trimmed) {
        requestIdRef.current += 1;
        setPosts([]);
        setMeta(null);
        setIsSearching(false);
        setIsLoadingMore(false);
        setLoadError(null);
        setLoadMoreError(null);
        setResultsAnnouncement('');
        return;
      }

      const currentRequestId = ++requestIdRef.current;

      if (append) {
        setIsLoadingMore(true);
        setLoadMoreError(null);
      } else {
        setIsSearching(true);
        setIsLoadingMore(false);
        setLoadError(null);
        setLoadMoreError(null);
      }

      try {
        const response = await postsApi.searchPosts({
          query: trimmed,
          page,
          limit: SEARCH_PAGE_LIMIT,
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

        if (!append) {
          const total = response.meta.total;
          setResultsAnnouncement(
            total === 0
              ? `No posts found for "${trimmed}".`
              : `Found ${total} ${total === 1 ? 'post' : 'posts'} for "${trimmed}".`,
          );
        }
      } catch (error) {
        if (currentRequestId !== requestIdRef.current) {
          return;
        }
        const message = extractErrorMessage(error, 'Failed to search posts.');
        if (append) {
          setLoadMoreError(message);
        } else {
          setLoadError(message);
        }
      } finally {
        if (currentRequestId === requestIdRef.current) {
          setIsSearching(false);
          setIsLoadingMore(false);
        }
      }
    },
    [],
  );

  // Debounced live search when the user types 2+ chars or clears the input
  useEffect(() => {
    if (debounceTimerRef.current !== null) {
      window.clearTimeout(debounceTimerRef.current);
      debounceTimerRef.current = null;
    }

    const trimmed = inputValue.trim();
    if (trimmed === activeQuery) {
      return;
    }

    if (trimmed.length > 0 && trimmed.length < LIVE_SEARCH_MIN_CHARS) {
      return;
    }

    debounceTimerRef.current = window.setTimeout(() => {
      debounceTimerRef.current = null;
      lastSyncedUrlQueryRef.current = trimmed;
      setActiveQuery(trimmed);
      router.replace(buildSearchHref(trimmed), { scroll: false });
    }, LIVE_SEARCH_DEBOUNCE_MS);

    return () => {
      if (debounceTimerRef.current !== null) {
        window.clearTimeout(debounceTimerRef.current);
        debounceTimerRef.current = null;
      }
    };
  }, [activeQuery, inputValue, router]);

  useEffect(() => {
    if (!currentProfileId) {
      return;
    }

    void executeSearchPage(activeQuery, 1, filters, false);

    return () => {
      requestIdRef.current += 1;
    };
  }, [activeQuery, currentProfileId, executeSearchPage, filters]);

  if (!account) {
    return null;
  }

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (debounceTimerRef.current !== null) {
      window.clearTimeout(debounceTimerRef.current);
      debounceTimerRef.current = null;
    }

    const trimmed = inputValue.trim();
    if (!trimmed) {
      setValidationError('Enter a keyword to search posts.');
      inputRef.current?.focus();
      return;
    }

    setValidationError(null);
    if (trimmed === activeQuery) {
      void executeSearchPage(trimmed, 1, filters, false);
      return;
    }

    lastSyncedUrlQueryRef.current = trimmed;
    setActiveQuery(trimmed);
    router.replace(buildSearchHref(trimmed), { scroll: false });
  };

  const handleClear = () => {
    if (debounceTimerRef.current !== null) {
      window.clearTimeout(debounceTimerRef.current);
      debounceTimerRef.current = null;
    }
    lastSyncedUrlQueryRef.current = '';
    setInputValue('');
    setActiveQuery('');
    setValidationError(null);
    router.replace(APP_ROUTES.SEARCH, { scroll: false });
    inputRef.current?.focus();
  };

  const handleLoadMore = () => {
    if (!meta?.hasNextPage || isLoadingMore || !activeQuery) {
      return;
    }
    void executeSearchPage(activeQuery, meta.page + 1, filters, true);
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

  const isFilteredByMedia = filters.mediaType !== 'all';

  return (
    <section aria-labelledby={headingId} className="mx-auto flex max-w-2xl flex-col gap-5">
      <div className="rounded-2xl border border-border bg-surface p-5 shadow-sm">
        <h1 id={headingId} className="text-lg font-bold text-ink">
          Search posts
        </h1>
        <p className="mt-0.5 text-sm text-ink-muted">
          Find public posts and posts from accounts you follow by caption text or @mentions.
        </p>

        <search className="mt-4 block">
          <form
            action={APP_ROUTES.SEARCH}
            method="GET"
            onSubmit={handleSubmit}
            noValidate
            className="flex flex-col gap-2"
          >
            <label htmlFor={searchInputId} className="text-xs font-semibold text-ink-muted">
              Search query
            </label>

            <div className="flex flex-col gap-2 sm:flex-row">
              <div className="relative flex-1">
                <SearchIcon
                  aria-hidden="true"
                  className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-subtle"
                />
                <input
                  ref={inputRef}
                  id={searchInputId}
                  name="q"
                  type="search"
                  value={inputValue}
                  onChange={(event) => {
                    setInputValue(event.target.value);
                    if (validationError) {
                      setValidationError(null);
                    }
                  }}
                  autoCapitalize="none"
                  autoCorrect="off"
                  spellCheck={false}
                  placeholder="Search captions, topics, or @username..."
                  aria-invalid={Boolean(validationError)}
                  aria-describedby={validationError ? validationErrorId : undefined}
                  className="min-h-[44px] w-full rounded-xl border border-border-strong bg-surface py-2 pl-10 pr-10 text-base text-ink placeholder:text-ink-subtle focus:border-brand focus:outline-none sm:text-sm"
                />
                {inputValue.length > 0 ? (
                  <button
                    type="button"
                    aria-label="Clear search query"
                    onClick={handleClear}
                    className="absolute right-1.5 top-1/2 inline-flex h-8 w-8 -translate-y-1/2 touch-manipulation items-center justify-center rounded-lg text-ink-muted transition-colors hover:bg-surface-elevated hover:text-ink"
                  >
                    <X aria-hidden="true" className="h-4 w-4" />
                  </button>
                ) : null}
              </div>

              <Button
                type="submit"
                variant="primary"
                size="md"
                isLoading={isSearching}
                className="shrink-0"
              >
                Search
              </Button>
            </div>

            {validationError ? (
              <p id={validationErrorId} role="alert" className="text-xs font-medium text-danger">
                {validationError}
              </p>
            ) : null}
          </form>
        </search>
      </div>

      <p className="visually-hidden" role="status" aria-live="polite">
        {resultsAnnouncement}
      </p>

      {activeQuery ? (
        <>
          <PostFilterBar
            value={filters}
            onChange={setFilters}
            disabled={isSearching || isLoadingMore}
          />

          {isSearching ? (
            <div role="status" aria-label="Searching posts" className="flex flex-col gap-5">
              <PostCardSkeleton />
              <PostCardSkeleton />
            </div>
          ) : loadError ? (
            <div className="flex flex-col gap-3">
              <Alert variant="error" title="Search failed">
                {loadError}
              </Alert>
              <div>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => void executeSearchPage(activeQuery, 1, filters, false)}
                >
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
                    No {filters.mediaType === 'image' ? 'photo' : 'video'} posts matched &ldquo;
                    {activeQuery}&rdquo;.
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
                  <p className="text-base font-semibold text-ink">
                    No posts found for &ldquo;{activeQuery}&rdquo;
                  </p>
                  <p className="mt-1 text-sm text-ink-muted">
                    Try a different keyword or check your spelling.
                  </p>
                  <div className="mt-4">
                    <Button type="button" variant="outline" size="sm" onClick={handleClear}>
                      Clear search
                    </Button>
                  </div>
                </>
              )}
            </div>
          ) : (
            <div className="flex flex-col gap-5">
              {meta ? (
                <p className="text-xs font-medium text-ink-muted">
                  Found {meta.total} {meta.total === 1 ? 'post' : 'posts'} for &ldquo;{activeQuery}
                  &rdquo;
                </p>
              ) : null}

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
        </>
      ) : (
        <div className="rounded-2xl border border-dashed border-border-strong bg-surface p-10 text-center">
          <div className="mx-auto mb-3 inline-flex h-11 w-11 items-center justify-center rounded-full bg-surface-elevated text-ink-muted">
            <SearchIcon aria-hidden="true" className="h-5 w-5" />
          </div>
          <p className="text-base font-semibold text-ink">Search across Innogram</p>
          <p className="mt-1 text-sm text-ink-muted">
            Enter a keyword above to search post captions and filter results by photos, videos, or
            engagement.
          </p>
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

export default function SearchPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto flex max-w-2xl flex-col gap-5">
          <PostCardSkeleton />
        </div>
      }
    >
      <SearchPostsContent />
    </Suspense>
  );
}

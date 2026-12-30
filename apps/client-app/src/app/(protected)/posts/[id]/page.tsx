'use client';

import { ArchivePostDialog } from '@/components/posts/archive-post-dialog';
import { DeletePostDialog } from '@/components/posts/delete-post-dialog';
import { PostCard } from '@/components/posts/post-card';
import { PostCardSkeleton } from '@/components/posts/post-card-skeleton';
import { PostFormModal } from '@/components/posts/post-form-modal';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { APP_ROUTES } from '@/config/routes';
import { useAuth } from '@/context/auth-context';
import { useAccountStatsSync } from '@/hooks/use-account-stats-sync';
import { ApiClientError, extractErrorMessage } from '@/lib/api/api-error';
import { postsApi } from '@/lib/api/posts.api';
import type { PostItem } from '@/types/post.types';
import { ArrowLeft, Lock } from 'lucide-react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { useCallback, useEffect, useRef, useState } from 'react';

interface PostErrorState {
  statusCode: number | null;
  message: string;
}

function safeDecodeParam(value: string): string {
  if (!value) {
    return '';
  }
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

export default function PostDetailPage() {
  const params = useParams<{ id: string }>();
  const rawId = typeof params.id === 'string' ? params.id : '';
  const postId = safeDecodeParam(rawId);

  const router = useRouter();
  const { account } = useAuth();
  const syncAccountStats = useAccountStatsSync();

  const [post, setPost] = useState<PostItem | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [errorState, setErrorState] = useState<PostErrorState | null>(null);

  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isArchiveDialogOpen, setIsArchiveDialogOpen] = useState(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);

  const requestIdRef = useRef(0);
  const currentProfileId = account?.profile.id ?? null;

  const loadPost = useCallback(async () => {
    if (!postId) {
      setErrorState({ statusCode: 404, message: 'Post identifier is missing.' });
      setIsLoading(false);
      return;
    }

    const currentRequestId = ++requestIdRef.current;
    setIsLoading(true);
    setErrorState(null);

    try {
      const loadedPost = await postsApi.getById(postId);
      if (currentRequestId !== requestIdRef.current) {
        return;
      }
      setPost(loadedPost);
    } catch (error) {
      if (currentRequestId !== requestIdRef.current) {
        return;
      }
      const statusCode = error instanceof ApiClientError ? error.statusCode : null;
      setErrorState({
        statusCode,
        message: extractErrorMessage(error, 'Failed to load post.'),
      });
    } finally {
      if (currentRequestId === requestIdRef.current) {
        setIsLoading(false);
      }
    }
  }, [postId]);

  useEffect(() => {
    setPost(null);
    setIsEditModalOpen(false);
    setIsArchiveDialogOpen(false);
    setIsDeleteDialogOpen(false);

    if (!currentProfileId) {
      return;
    }

    void loadPost();

    return () => {
      requestIdRef.current += 1;
    };
  }, [currentProfileId, loadPost]);

  if (!account) {
    return null;
  }

  const isOwnPost = Boolean(post && post.profileId === account.profile.id);

  const handleBack = () => {
    if (typeof window !== 'undefined' && window.history.length > 1) {
      router.back();
      return;
    }
    router.push(APP_ROUTES.FEED);
  };

  const handlePostArchiveToggled = (updatedPost: PostItem) => {
    setPost(updatedPost);
    void syncAccountStats();
  };

  const handlePostDeleted = () => {
    void syncAccountStats();
    router.replace(APP_ROUTES.PROFILE);
  };

  return (
    <section aria-label="Post details" className="mx-auto flex max-w-2xl flex-col gap-5">
      <div className="flex items-center justify-between gap-3">
        <Button
          type="button"
          variant="ghost"
          size="sm"
          leftIcon={<ArrowLeft className="h-4 w-4" />}
          onClick={handleBack}
        >
          Back
        </Button>

        <Link
          href={APP_ROUTES.FEED}
          className="text-xs font-semibold text-ink-muted hover:text-ink hover:underline"
        >
          Go to feed
        </Link>
      </div>

      {isLoading ? (
        <div role="status" aria-label="Loading post">
          <PostCardSkeleton />
        </div>
      ) : errorState ? (
        errorState.statusCode === 403 ? (
          <div className="rounded-2xl border border-border bg-surface p-10 text-center shadow-sm">
            <div className="mx-auto mb-3 inline-flex h-12 w-12 items-center justify-center rounded-full border border-border-strong text-ink">
              <Lock aria-hidden="true" className="h-5 w-5" />
            </div>
            <h1 className="text-base font-bold text-ink">This post is private</h1>
            <p className="mt-1 text-sm text-ink-muted">
              Only approved followers can view posts from this account.
            </p>
            <div className="mt-5">
              <Link href={APP_ROUTES.FEED}>
                <Button variant="outline" size="sm">
                  Back to feed
                </Button>
              </Link>
            </div>
          </div>
        ) : (
          <div className="flex flex-col gap-4">
            <h1 className="visually-hidden">
              {errorState.statusCode === 404 ? 'Post not found' : 'Could not load post'}
            </h1>
            <Alert
              variant="error"
              title={errorState.statusCode === 404 ? 'Post not found' : 'Could not load post'}
            >
              {errorState.statusCode === 404
                ? 'This post may have been deleted or archived.'
                : errorState.message}
            </Alert>
            <div className="flex flex-wrap items-center gap-2">
              {errorState.statusCode !== 404 ? (
                <Button type="button" variant="outline" size="sm" onClick={() => void loadPost()}>
                  Try again
                </Button>
              ) : null}
              <Link href={APP_ROUTES.FEED}>
                <Button variant="primary" size="sm">
                  Back to feed
                </Button>
              </Link>
            </div>
          </div>
        )
      ) : post ? (
        <>
          <h1 className="visually-hidden">Post by @{post.profile.username}</h1>

          <PostCard
            key={post.id}
            post={post}
            onPostUpdated={setPost}
            isPriority
            isDetailView
            initialCommentsOpen
            isOwnPost={isOwnPost}
            onEdit={isOwnPost ? () => setIsEditModalOpen(true) : undefined}
            onToggleArchive={isOwnPost ? () => setIsArchiveDialogOpen(true) : undefined}
            onDelete={isOwnPost ? () => setIsDeleteDialogOpen(true) : undefined}
          />

          <PostFormModal
            isOpen={isEditModalOpen}
            initialPost={post}
            onClose={() => setIsEditModalOpen(false)}
            onSaved={setPost}
          />

          <ArchivePostDialog
            post={isArchiveDialogOpen ? post : null}
            onClose={() => setIsArchiveDialogOpen(false)}
            onUpdated={handlePostArchiveToggled}
          />

          <DeletePostDialog
            post={isDeleteDialogOpen ? post : null}
            onClose={() => setIsDeleteDialogOpen(false)}
            onDeleted={handlePostDeleted}
          />
        </>
      ) : null}
    </section>
  );
}

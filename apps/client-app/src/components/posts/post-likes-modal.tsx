'use client';

import { Alert } from '@/components/ui/alert';
import { Avatar } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { ModalDialog } from '@/components/ui/modal-dialog';
import { Spinner } from '@/components/ui/spinner';
import { APP_ROUTES } from '@/config/routes';
import { extractErrorMessage } from '@/lib/api/api-error';
import { postsApi } from '@/lib/api/posts.api';
import type { PaginatedMeta } from '@/types/pagination.types';
import type { PostLikeUserItem } from '@/types/post.types';
import Link from 'next/link';
import { useCallback, useEffect, useRef, useState } from 'react';

export interface PostLikesModalProps {
  postId: string;
  isOpen: boolean;
  onClose: () => void;
}

const LIKES_PAGE_LIMIT = 20;

export function PostLikesModal({ postId, isOpen, onClose }: PostLikesModalProps) {
  const [likes, setLikes] = useState<PostLikeUserItem[]>([]);
  const [meta, setMeta] = useState<PaginatedMeta | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const requestIdRef = useRef(0);

  const loadLikesPage = useCallback(
    async (page: number, append: boolean) => {
      const currentRequestId = ++requestIdRef.current;

      if (append) {
        setIsLoadingMore(true);
      } else {
        setIsLoading(true);
      }
      setErrorMessage(null);

      try {
        const response = await postsApi.getPostLikes(postId, {
          page,
          limit: LIKES_PAGE_LIMIT,
        });

        if (currentRequestId !== requestIdRef.current) {
          return;
        }

        setMeta(response.meta);
        setLikes((prev) => {
          if (!append) {
            return response.items;
          }
          const existingProfileIds = new Set(prev.map((item) => item.profileId));
          const uniqueNext = response.items.filter(
            (item) => !existingProfileIds.has(item.profileId),
          );
          return [...prev, ...uniqueNext];
        });
      } catch (error) {
        if (currentRequestId !== requestIdRef.current) {
          return;
        }
        setErrorMessage(extractErrorMessage(error, 'Failed to load likes.'));
      } finally {
        if (currentRequestId === requestIdRef.current) {
          setIsLoading(false);
          setIsLoadingMore(false);
        }
      }
    },
    [postId],
  );

  useEffect(() => {
    if (!isOpen) {
      requestIdRef.current += 1;
      setLikes([]);
      setMeta(null);
      setErrorMessage(null);
      setIsLoading(false);
      setIsLoadingMore(false);
      return;
    }

    void loadLikesPage(1, false);
  }, [isOpen, loadLikesPage]);

  return (
    <ModalDialog isOpen={isOpen} onClose={onClose} title="Likes" maxWidthClassName="max-w-md">
      <div className="flex max-h-[60vh] flex-col gap-3 overflow-y-auto pr-1">
        {isLoading ? (
          <div className="flex justify-center py-8">
            <Spinner size="md" label="Loading likes..." />
          </div>
        ) : errorMessage && likes.length === 0 ? (
          <div className="flex flex-col gap-3">
            <Alert variant="error" title="Could not load likes">
              {errorMessage}
            </Alert>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => void loadLikesPage(1, false)}
            >
              Try again
            </Button>
          </div>
        ) : likes.length === 0 ? (
          <p className="py-6 text-center text-sm text-ink-muted">No likes yet.</p>
        ) : (
          <>
            <ul className="divide-y divide-border">
              {likes.map((item) => (
                <li key={item.profileId} className="py-2.5 first:pt-0 last:pb-0">
                  <Link
                    href={APP_ROUTES.profileByUsername(item.profile.username)}
                    onClick={onClose}
                    className="flex items-center gap-3 rounded-xl px-1.5 py-1 transition-colors hover:bg-surface-muted"
                  >
                    <Avatar
                      src={item.profile.avatarUrl}
                      alt={`${item.profile.username} avatar`}
                      fallbackText={item.profile.displayName || item.profile.username}
                      size="sm"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-ink">
                        {item.profile.displayName || item.profile.username}
                      </p>
                      <p className="truncate text-xs text-ink-muted">@{item.profile.username}</p>
                    </div>
                  </Link>
                </li>
              ))}
            </ul>

            {errorMessage ? <Alert variant="error">{errorMessage}</Alert> : null}

            {meta?.hasNextPage ? (
              <Button
                type="button"
                variant="outline"
                size="sm"
                fullWidth
                isLoading={isLoadingMore}
                onClick={() => void loadLikesPage(meta.page + 1, true)}
              >
                Load more
              </Button>
            ) : null}
          </>
        )}
      </div>
    </ModalDialog>
  );
}

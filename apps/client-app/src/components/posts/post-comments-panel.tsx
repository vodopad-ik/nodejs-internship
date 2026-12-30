'use client';

import { Alert } from '@/components/ui/alert';
import { Avatar } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';
import { APP_ROUTES } from '@/config/routes';
import { extractErrorMessage } from '@/lib/api/api-error';
import { commentsApi } from '@/lib/api/comments.api';
import { formatFullDateTime, formatRelativeTime } from '@/lib/utils/format-date';
import {
  MAX_COMMENT_LENGTH,
  commentFormSchema,
  type CommentFormValues,
} from '@/lib/validations/comment.schema';
import type { CommentItem } from '@/types/comment.types';
import type { PaginatedMeta } from '@/types/pagination.types';
import { zodResolver } from '@hookform/resolvers/zod';
import { Send } from 'lucide-react';
import Link from 'next/link';
import { useCallback, useEffect, useId, useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import { RichTextContent } from './rich-text-content';

export interface PostCommentsPanelProps {
  postId: string;
  isArchived: boolean;
  panelId: string;
  autoFocusInput?: boolean;
  onCommentCreated: () => void;
}

const COMMENTS_PAGE_LIMIT = 10;

export function PostCommentsPanel({
  postId,
  isArchived,
  panelId,
  autoFocusInput = false,
  onCommentCreated,
}: PostCommentsPanelProps) {
  const inputId = useId();
  const [comments, setComments] = useState<CommentItem[]>([]);
  const [meta, setMeta] = useState<PaginatedMeta | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const requestIdRef = useRef(0);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<CommentFormValues>({
    resolver: zodResolver(commentFormSchema),
    defaultValues: { content: '' },
  });

  const contentValue = watch('content') ?? '';
  const { ref: registerInputRef, ...contentField } = register('content');

  const loadCommentsPage = useCallback(
    async (page: number, append: boolean) => {
      const currentRequestId = ++requestIdRef.current;

      if (append) {
        setIsLoadingMore(true);
      } else {
        setIsLoading(true);
      }
      setLoadError(null);

      try {
        const response = await commentsApi.getByPost(postId, {
          page,
          limit: COMMENTS_PAGE_LIMIT,
        });

        if (currentRequestId !== requestIdRef.current) {
          return;
        }

        setMeta(response.meta);
        setComments((prev) => {
          if (!append) {
            return response.items;
          }
          const existingIds = new Set(prev.map((comment) => comment.id));
          const uniqueNext = response.items.filter((comment) => !existingIds.has(comment.id));
          return [...prev, ...uniqueNext];
        });
      } catch (error) {
        if (currentRequestId !== requestIdRef.current) {
          return;
        }
        setLoadError(extractErrorMessage(error, 'Failed to load comments.'));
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
    void loadCommentsPage(1, false);
    return () => {
      requestIdRef.current += 1;
    };
  }, [loadCommentsPage]);

  useEffect(() => {
    if (autoFocusInput && !isArchived) {
      inputRef.current?.focus();
    }
  }, [autoFocusInput, isArchived]);

  const onSubmit = async (values: CommentFormValues) => {
    setSubmitError(null);

    try {
      const createdComment = await commentsApi.create(postId, {
        content: values.content,
      });

      setComments((prev) => [
        createdComment,
        ...prev.filter((comment) => comment.id !== createdComment.id),
      ]);
      setMeta((prev) => (prev ? { ...prev, total: prev.total + 1 } : prev));
      reset({ content: '' });
      onCommentCreated();
    } catch (error) {
      setSubmitError(extractErrorMessage(error, 'Failed to post comment.'));
    }
  };

  return (
    <div
      id={panelId}
      className="flex flex-col gap-3 border-t border-border bg-surface-muted/60 px-4 py-3.5"
    >
      {!isArchived ? (
        <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex flex-col gap-2">
          <div className="flex items-start gap-2">
            <label htmlFor={inputId} className="visually-hidden">
              Add a comment
            </label>
            <input
              id={inputId}
              type="text"
              maxLength={MAX_COMMENT_LENGTH}
              placeholder="Add a comment... Use @username to mention"
              disabled={isSubmitting}
              aria-invalid={Boolean(errors.content)}
              className="min-h-[40px] flex-1 rounded-xl border border-border-strong bg-surface px-3.5 py-2 text-sm text-ink placeholder:text-ink-subtle focus:border-brand focus:outline-none disabled:cursor-not-allowed disabled:bg-surface-elevated"
              {...contentField}
              ref={(node) => {
                registerInputRef(node);
                inputRef.current = node;
              }}
            />
            <Button
              type="submit"
              variant="primary"
              size="sm"
              isLoading={isSubmitting}
              disabled={contentValue.trim().length === 0}
              aria-label="Post comment"
              leftIcon={<Send className="h-3.5 w-3.5" />}
              className="min-h-[40px] shrink-0"
            >
              Post
            </Button>
          </div>

          {errors.content?.message ? (
            <p role="alert" className="text-xs font-medium text-danger">
              {errors.content.message}
            </p>
          ) : null}

          {contentValue.length > MAX_COMMENT_LENGTH - 200 ? (
            <p className="text-right text-xs text-ink-muted">
              {contentValue.length} / {MAX_COMMENT_LENGTH}
            </p>
          ) : null}

          {submitError ? <Alert variant="error">{submitError}</Alert> : null}
        </form>
      ) : (
        <p className="text-xs text-ink-muted">Comments are closed on archived posts.</p>
      )}

      {isLoading ? (
        <div className="flex justify-center py-4">
          <Spinner size="sm" label="Loading comments..." />
        </div>
      ) : loadError && comments.length === 0 ? (
        <div className="flex flex-col gap-2">
          <Alert variant="error">{loadError}</Alert>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => void loadCommentsPage(1, false)}
          >
            Try again
          </Button>
        </div>
      ) : comments.length === 0 ? (
        <p className="py-2 text-center text-xs text-ink-muted">
          No comments yet. Start the conversation!
        </p>
      ) : (
        <div className="flex flex-col gap-3">
          <ul className="flex flex-col gap-3">
            {comments.map((comment) => {
              const relativeTime = formatRelativeTime(comment.createdAt);
              const fullTime = formatFullDateTime(comment.createdAt);

              return (
                <li key={comment.id} className="flex items-start gap-2.5">
                  <Link
                    href={APP_ROUTES.profileByUsername(comment.profile.username)}
                    className="mt-0.5 shrink-0"
                    aria-label={`View @${comment.profile.username}'s profile`}
                  >
                    <Avatar
                      src={comment.profile.avatarUrl}
                      alt={`${comment.profile.username} avatar`}
                      fallbackText={comment.profile.displayName || comment.profile.username}
                      size="xs"
                    />
                  </Link>

                  <div className="min-w-0 flex-1">
                    <p className="text-sm leading-snug text-ink">
                      <Link
                        href={APP_ROUTES.profileByUsername(comment.profile.username)}
                        className="mr-1.5 font-semibold text-ink hover:underline"
                      >
                        @{comment.profile.username}
                      </Link>
                      <RichTextContent text={comment.content} mentions={comment.mentions} />
                    </p>

                    <div className="mt-1 flex flex-wrap items-center gap-3 text-xs text-ink-muted">
                      {relativeTime ? (
                        <time dateTime={comment.createdAt} title={fullTime}>
                          {relativeTime}
                        </time>
                      ) : null}
                      {comment.likesCount > 0 ? (
                        <span>
                          {comment.likesCount} {comment.likesCount === 1 ? 'like' : 'likes'}
                        </span>
                      ) : null}
                      {comment.repliesCount > 0 ? (
                        <span>
                          {comment.repliesCount} {comment.repliesCount === 1 ? 'reply' : 'replies'}
                        </span>
                      ) : null}
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>

          {loadError ? <Alert variant="error">{loadError}</Alert> : null}

          {meta?.hasNextPage ? (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              isLoading={isLoadingMore}
              onClick={() => void loadCommentsPage(meta.page + 1, true)}
              className="self-start text-xs text-ink-muted hover:text-ink"
            >
              Load more comments
            </Button>
          ) : null}
        </div>
      )}
    </div>
  );
}

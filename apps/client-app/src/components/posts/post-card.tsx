'use client';

import { Alert } from '@/components/ui/alert';
import { Avatar } from '@/components/ui/avatar';
import { APP_ROUTES } from '@/config/routes';
import { ApiClientError, extractErrorMessage } from '@/lib/api/api-error';
import { postsApi } from '@/lib/api/posts.api';
import { formatFullDateTime, formatRelativeTime } from '@/lib/utils/format-date';
import type { PostItem } from '@/types/post.types';
import {
  Archive,
  ArchiveRestore,
  Check,
  Heart,
  MessageCircle,
  Pencil,
  Share2,
  Trash2,
} from 'lucide-react';
import Link from 'next/link';
import { useEffect, useId, useRef, useState } from 'react';
import { PostCommentsPanel } from './post-comments-panel';
import { PostLikesModal } from './post-likes-modal';
import { PostMediaCarousel } from './post-media-carousel';
import { RichTextContent } from './rich-text-content';

export interface PostCardProps {
  post: PostItem;
  onPostUpdated: (updatedPost: PostItem) => void;
  /** True only for the first above-the-fold post so its cover media receives high LCP priority. */
  isPriority?: boolean;
  /** Optional canonical path override for the Share button; defaults to /posts/[id]. */
  sharePath?: string;
  /** True on /posts/[id] so the timestamp does not link back to the current page. */
  isDetailView?: boolean;
  isOwnPost?: boolean;
  onEdit?: (post: PostItem) => void;
  onToggleArchive?: (post: PostItem) => void;
  onDelete?: (post: PostItem) => void;
  initialCommentsOpen?: boolean;
}

const CAPTION_COLLAPSE_CHAR_LIMIT = 220;
const CAPTION_COLLAPSE_LINE_LIMIT = 4;
const SHARE_FEEDBACK_DURATION_MS = 2_000;
const EDITED_THRESHOLD_MS = 1_000;

let lastShareAnnouncement = '';

function legacyCopyText(text: string): boolean {
  if (typeof document === 'undefined') {
    return false;
  }

  const previousFocus =
    document.activeElement instanceof HTMLElement ? document.activeElement : null;
  const field = document.createElement('textarea');
  field.value = text;
  field.setAttribute('readonly', '');
  field.style.cssText = 'position:fixed;inset-block-start:0;opacity:0';
  document.body.append(field);
  field.select();

  try {
    return document.execCommand('copy');
  } finally {
    field.remove();
    previousFocus?.focus({ preventScroll: true });
  }
}

async function copyTextToClipboard(text: string): Promise<void> {
  if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return;
    } catch {
      // Fall through to legacy copy when clipboard API is blocked
    }
  }

  if (!legacyCopyText(text)) {
    throw new Error('Could not copy link to clipboard.');
  }
}

export function PostCard({
  post,
  onPostUpdated,
  isPriority = false,
  sharePath,
  isDetailView = false,
  isOwnPost = false,
  onEdit,
  onToggleArchive,
  onDelete,
  initialCommentsOpen = false,
}: PostCardProps) {
  const commentsPanelId = useId();
  const [isLikePending, setIsLikePending] = useState(false);
  const [isLikesModalOpen, setIsLikesModalOpen] = useState(false);
  const [isCommentsOpen, setIsCommentsOpen] = useState(initialCommentsOpen);
  const [autoFocusCommentInput, setAutoFocusCommentInput] = useState(false);
  const [isCaptionExpanded, setIsCaptionExpanded] = useState(false);
  const [shareState, setShareState] = useState<'idle' | 'copied' | 'failed'>('idle');
  const [shareStatusAnnouncement, setShareStatusAnnouncement] = useState('');
  const [actionError, setActionError] = useState<string | null>(null);

  const isMountedRef = useRef(true);
  const latestPostRef = useRef(post);
  const shareTimerRef = useRef<number | null>(null);

  latestPostRef.current = post;

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      if (shareTimerRef.current !== null) {
        window.clearTimeout(shareTimerRef.current);
      }
    };
  }, []);

  const authorProfileHref = APP_ROUTES.profileByUsername(post.profile.username);
  const postDetailHref = APP_ROUTES.postById(post.id);
  const authorDisplayLabel = post.profile.displayName || post.profile.username;

  const relativeTime = formatRelativeTime(post.updatedAt);
  const fullDateTime = formatFullDateTime(post.updatedAt);
  const createdMs = new Date(post.createdAt).getTime();
  const updatedMs = new Date(post.updatedAt).getTime();
  const isEdited =
    !Number.isNaN(createdMs) &&
    !Number.isNaN(updatedMs) &&
    updatedMs - createdMs > EDITED_THRESHOLD_MS;

  const isLongCaption =
    post.content.length > CAPTION_COLLAPSE_CHAR_LIMIT ||
    post.content.split('\n').length > CAPTION_COLLAPSE_LINE_LIMIT;

  const showOwnerControls = Boolean(isOwnPost && (onEdit || onToggleArchive || onDelete));

  const announceShareStatus = (message: string) => {
    let nextMessage = message;
    if (nextMessage === lastShareAnnouncement) {
      nextMessage += '\u00A0';
    }
    lastShareAnnouncement = nextMessage;
    setShareStatusAnnouncement(nextMessage);
  };

  const handleToggleLike = async () => {
    if (isLikePending || post.isArchived) {
      return;
    }

    const previousIsLiked = post.isLiked;
    const nextIsLiked = !previousIsLiked;
    const nextLikesCount = Math.max(0, post.likesCount + (nextIsLiked ? 1 : -1));
    const appliedLikesDelta = nextLikesCount - post.likesCount;

    setActionError(null);
    setIsLikePending(true);
    onPostUpdated({
      ...latestPostRef.current,
      isLiked: nextIsLiked,
      likesCount: nextLikesCount,
    });

    try {
      if (nextIsLiked) {
        await postsApi.like(post.id);
      } else {
        await postsApi.unlike(post.id);
      }
    } catch (error) {
      if (!isMountedRef.current) {
        return;
      }

      if (
        error instanceof ApiClientError &&
        (error.statusCode === 409 || error.statusCode === 404)
      ) {
        try {
          const freshPost = await postsApi.getById(post.id);
          if (isMountedRef.current) {
            onPostUpdated(freshPost);
          }
          return;
        } catch {
          // Fall back to reverting optimistic update below
        }
      }

      onPostUpdated({
        ...latestPostRef.current,
        isLiked: previousIsLiked,
        likesCount: Math.max(0, latestPostRef.current.likesCount - appliedLikesDelta),
      });
      setActionError(
        extractErrorMessage(error, nextIsLiked ? 'Failed to like post.' : 'Failed to remove like.'),
      );
    } finally {
      if (isMountedRef.current) {
        setIsLikePending(false);
      }
    }
  };

  const handleToggleComments = (focusInput: boolean) => {
    setAutoFocusCommentInput(focusInput);
    setIsCommentsOpen((prev) => !prev);
  };

  const handleCommentCreated = () => {
    onPostUpdated({
      ...latestPostRef.current,
      commentsCount: latestPostRef.current.commentsCount + 1,
    });
  };

  const handleShare = async () => {
    setActionError(null);

    const targetPath = sharePath ?? postDetailHref;
    const shareUrl = new URL(targetPath, window.location.origin).toString();

    if (shareTimerRef.current !== null) {
      window.clearTimeout(shareTimerRef.current);
      shareTimerRef.current = null;
    }

    try {
      await copyTextToClipboard(shareUrl);
      if (!isMountedRef.current) {
        return;
      }
      setShareState('copied');
      announceShareStatus('Post link copied to clipboard.');
    } catch (error) {
      if (!isMountedRef.current) {
        return;
      }
      setShareState('failed');
      setActionError(extractErrorMessage(error, 'Could not copy post link.'));
      announceShareStatus('Could not copy post link.');
    }

    shareTimerRef.current = window.setTimeout(() => {
      if (isMountedRef.current) {
        setShareState('idle');
      }
      shareTimerRef.current = null;
    }, SHARE_FEEDBACK_DURATION_MS);
  };

  return (
    <article
      id={`post-${post.id}`}
      className="overflow-hidden rounded-2xl border border-border bg-surface shadow-sm"
    >
      {/* Author Header */}
      <header className="flex items-center justify-between gap-3 px-4 py-3">
        <div className="flex min-w-0 items-center gap-3">
          <Link
            href={authorProfileHref}
            aria-label={`View @${post.profile.username}'s profile`}
            className="shrink-0 rounded-full"
          >
            <Avatar
              src={post.profile.avatarUrl}
              alt={`${post.profile.username} avatar`}
              fallbackText={authorDisplayLabel}
              size="sm"
            />
          </Link>

          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <Link
                href={authorProfileHref}
                className="truncate text-sm font-semibold text-ink hover:underline"
              >
                {authorDisplayLabel}
              </Link>
              {post.isArchived ? (
                <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-surface-elevated px-2 py-0.5 text-[11px] font-semibold text-ink-muted">
                  <Archive aria-hidden="true" className="h-3 w-3" />
                  Archived
                </span>
              ) : null}
            </div>

            <div className="flex flex-wrap items-center gap-1.5 text-xs text-ink-muted">
              <Link href={authorProfileHref} className="truncate hover:underline">
                @{post.profile.username}
              </Link>
              {relativeTime ? (
                <>
                  <span aria-hidden="true">·</span>
                  {isDetailView ? (
                    <time dateTime={post.updatedAt} title={fullDateTime}>
                      {relativeTime}
                    </time>
                  ) : (
                    <Link
                      href={postDetailHref}
                      className="hover:underline"
                      aria-label={`Open post from ${fullDateTime || relativeTime}`}
                    >
                      <time dateTime={post.updatedAt} title={fullDateTime}>
                        {relativeTime}
                      </time>
                    </Link>
                  )}
                </>
              ) : null}
              {isEdited ? (
                <>
                  <span aria-hidden="true">·</span>
                  <span>Edited</span>
                </>
              ) : null}
            </div>
          </div>
        </div>

        {showOwnerControls ? (
          <div className="flex shrink-0 items-center gap-1">
            {onEdit && !post.isArchived ? (
              <button
                type="button"
                aria-label="Edit post"
                onClick={() => onEdit(post)}
                className="inline-flex h-9 w-9 touch-manipulation items-center justify-center rounded-lg text-ink-muted transition-colors hover:bg-surface-elevated hover:text-ink"
              >
                <Pencil aria-hidden="true" className="h-4 w-4" />
              </button>
            ) : null}
            {onToggleArchive ? (
              <button
                type="button"
                aria-label={post.isArchived ? 'Restore post' : 'Archive post'}
                onClick={() => onToggleArchive(post)}
                className="inline-flex h-9 w-9 touch-manipulation items-center justify-center rounded-lg text-ink-muted transition-colors hover:bg-surface-elevated hover:text-ink"
              >
                {post.isArchived ? (
                  <ArchiveRestore aria-hidden="true" className="h-4 w-4" />
                ) : (
                  <Archive aria-hidden="true" className="h-4 w-4" />
                )}
              </button>
            ) : null}
            {onDelete ? (
              <button
                type="button"
                aria-label="Delete post"
                onClick={() => onDelete(post)}
                className="inline-flex h-9 w-9 touch-manipulation items-center justify-center rounded-lg text-ink-muted transition-colors hover:bg-danger-subtle hover:text-danger"
              >
                <Trash2 aria-hidden="true" className="h-4 w-4" />
              </button>
            ) : null}
          </div>
        ) : null}
      </header>

      {/* Media Gallery / Carousel */}
      <PostMediaCarousel
        assets={post.postAssets}
        authorUsername={post.profile.username}
        isPriority={isPriority}
      />

      {/* Interaction Bar & Caption */}
      <div className="flex flex-col gap-2.5 px-4 py-3.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1">
            <button
              type="button"
              aria-pressed={post.isLiked}
              aria-label={post.isLiked ? 'Unlike post' : 'Like post'}
              disabled={isLikePending || post.isArchived}
              onClick={() => void handleToggleLike()}
              className={`inline-flex min-h-[40px] min-w-[40px] touch-manipulation items-center justify-center gap-1.5 rounded-xl px-2.5 text-sm font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${
                post.isLiked
                  ? 'text-danger hover:bg-danger-subtle'
                  : 'text-ink hover:bg-surface-elevated'
              }`}
            >
              <Heart
                aria-hidden="true"
                className={`h-5 w-5 transition-transform ${
                  post.isLiked ? 'fill-danger text-danger' : ''
                }`}
              />
              <span>{post.likesCount}</span>
            </button>

            <button
              type="button"
              aria-expanded={isCommentsOpen}
              aria-controls={commentsPanelId}
              aria-label={isCommentsOpen ? 'Hide comments' : 'Comment on post'}
              onClick={() => handleToggleComments(true)}
              className={`inline-flex min-h-[40px] min-w-[40px] touch-manipulation items-center justify-center gap-1.5 rounded-xl px-2.5 text-sm font-semibold transition-colors ${
                isCommentsOpen
                  ? 'bg-surface-elevated text-ink'
                  : 'text-ink hover:bg-surface-elevated'
              }`}
            >
              <MessageCircle aria-hidden="true" className="h-5 w-5" />
              <span>{post.commentsCount}</span>
            </button>
          </div>

          <button
            type="button"
            aria-label="Share post link"
            onClick={() => void handleShare()}
            className={`inline-flex min-h-[40px] touch-manipulation items-center justify-center gap-1.5 rounded-xl px-3 text-sm font-medium transition-colors ${
              shareState === 'copied'
                ? 'bg-emerald-50 text-emerald-700'
                : 'text-ink-muted hover:bg-surface-elevated hover:text-ink'
            }`}
          >
            {shareState === 'copied' ? (
              <>
                <Check aria-hidden="true" className="h-4 w-4" />
                <span>Copied</span>
              </>
            ) : (
              <>
                <Share2 aria-hidden="true" className="h-4 w-4" />
                <span>Share</span>
              </>
            )}
          </button>
        </div>

        <p className="visually-hidden" role="status" aria-live="polite">
          {shareStatusAnnouncement}
        </p>

        {actionError ? <Alert variant="error">{actionError}</Alert> : null}

        {post.likesCount > 0 ? (
          <div>
            <button
              type="button"
              onClick={() => setIsLikesModalOpen(true)}
              className="text-sm font-semibold text-ink hover:underline"
            >
              {post.likesCount} {post.likesCount === 1 ? 'like' : 'likes'}
            </button>
          </div>
        ) : null}

        {/* Caption with @mention highlighting */}
        <div className="text-sm leading-relaxed text-ink">
          <div className={isLongCaption && !isCaptionExpanded ? 'line-clamp-3' : ''}>
            <Link
              href={authorProfileHref}
              className="mr-1.5 font-semibold text-ink hover:underline"
            >
              @{post.profile.username}
            </Link>
            <RichTextContent text={post.content} />
          </div>

          {isLongCaption ? (
            <button
              type="button"
              onClick={() => setIsCaptionExpanded((prev) => !prev)}
              className="mt-1 text-xs font-semibold text-ink-muted hover:text-ink"
            >
              {isCaptionExpanded ? 'Show less' : 'more'}
            </button>
          ) : null}
        </div>

        {!isCommentsOpen && post.commentsCount > 0 ? (
          <div>
            <button
              type="button"
              onClick={() => handleToggleComments(false)}
              className="text-xs font-medium text-ink-muted hover:text-ink"
            >
              {post.commentsCount === 1
                ? 'View 1 comment'
                : `View all ${post.commentsCount} comments`}
            </button>
          </div>
        ) : null}
      </div>

      {isCommentsOpen ? (
        <PostCommentsPanel
          postId={post.id}
          isArchived={post.isArchived}
          panelId={commentsPanelId}
          autoFocusInput={autoFocusCommentInput}
          onCommentCreated={handleCommentCreated}
        />
      ) : null}

      <PostLikesModal
        postId={post.id}
        isOpen={isLikesModalOpen}
        onClose={() => setIsLikesModalOpen(false)}
      />
    </article>
  );
}

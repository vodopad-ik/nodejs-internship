'use client';

import { Button } from '@/components/ui/button';
import { APP_ROUTES } from '@/config/routes';
import { isVideoAsset } from '@/constants/media.constants';
import type { PostItem } from '@/types/post.types';
import {
  Archive,
  ArchiveRestore,
  Film,
  Heart,
  Images,
  MessageCircle,
  Pencil,
  Trash2,
} from 'lucide-react';
import Link from 'next/link';

export interface ManageablePostTileProps {
  post: PostItem;
  onEdit?: (post: PostItem) => void;
  onToggleArchive: (post: PostItem) => void;
  onDelete: (post: PostItem) => void;
}

function formatPostDate(isoDate: string): string {
  const parsed = new Date(isoDate);
  if (Number.isNaN(parsed.getTime())) {
    return '';
  }
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(parsed);
}

export function ManageablePostTile({
  post,
  onEdit,
  onToggleArchive,
  onDelete,
}: ManageablePostTileProps) {
  const sortedAssets = [...post.postAssets].sort((a, b) => a.orderIndex - b.orderIndex);
  const coverAsset = sortedAssets[0]?.asset ?? null;
  const mediaCount = sortedAssets.length;
  const isCoverVideo = coverAsset ? isVideoAsset(coverAsset.fileType, coverAsset.filePath) : false;

  const formattedDate = formatPostDate(post.updatedAt);
  const postDetailHref = APP_ROUTES.postById(post.id);

  return (
    <article className="flex flex-col overflow-hidden rounded-2xl border border-border bg-surface shadow-sm">
      <Link
        href={postDetailHref}
        aria-label={`Open post by @${post.profile.username}`}
        className="group relative block aspect-square w-full overflow-hidden bg-zinc-950"
      >
        {coverAsset ? (
          isCoverVideo ? (
            <video
              src={coverAsset.filePath}
              muted
              playsInline
              preload="metadata"
              aria-label={`Post video preview by @${post.profile.username}`}
              className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-[1.02]"
            />
          ) : (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={coverAsset.filePath}
              alt={`Post image preview by @${post.profile.username}`}
              loading="lazy"
              className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-[1.02]"
            />
          )
        ) : (
          <div className="flex h-full w-full items-center justify-center bg-surface-elevated text-xs text-ink-muted">
            No media
          </div>
        )}

        <div className="pointer-events-none absolute inset-x-2.5 top-2.5 flex items-center justify-between gap-2">
          {post.isArchived ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-black/70 px-2.5 py-1 text-[11px] font-semibold text-white backdrop-blur-sm">
              <Archive aria-hidden="true" className="h-3 w-3" />
              <span>Archived</span>
            </span>
          ) : (
            <span />
          )}

          {mediaCount > 1 || isCoverVideo ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-black/70 px-2.5 py-1 text-[11px] font-semibold text-white backdrop-blur-sm">
              {isCoverVideo ? (
                <Film aria-hidden="true" className="h-3.5 w-3.5" />
              ) : (
                <Images aria-hidden="true" className="h-3.5 w-3.5" />
              )}
              {mediaCount > 1 ? <span>{mediaCount}</span> : null}
            </span>
          ) : null}
        </div>
      </Link>

      <div className="flex flex-1 flex-col justify-between gap-3 p-4">
        <div className="flex flex-col gap-2">
          <Link
            href={postDetailHref}
            className="line-clamp-2 text-sm text-ink transition-colors hover:text-brand"
          >
            {post.content}
          </Link>

          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-ink-muted">
            <div className="flex items-center gap-3">
              <span className="inline-flex items-center gap-1">
                <Heart aria-hidden="true" className="h-3.5 w-3.5" />
                <span>{post.likesCount}</span>
              </span>
              <span className="inline-flex items-center gap-1">
                <MessageCircle aria-hidden="true" className="h-3.5 w-3.5" />
                <span>{post.commentsCount}</span>
              </span>
            </div>
            {formattedDate ? <time dateTime={post.updatedAt}>{formattedDate}</time> : null}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 border-t border-border pt-3">
          {!post.isArchived && onEdit ? (
            <Button
              type="button"
              variant="outline"
              size="sm"
              leftIcon={<Pencil className="h-3.5 w-3.5" />}
              onClick={() => onEdit(post)}
              className="flex-1"
            >
              Edit
            </Button>
          ) : null}

          <Button
            type="button"
            variant="secondary"
            size="sm"
            leftIcon={
              post.isArchived ? (
                <ArchiveRestore className="h-3.5 w-3.5" />
              ) : (
                <Archive className="h-3.5 w-3.5" />
              )
            }
            onClick={() => onToggleArchive(post)}
            className="flex-1"
          >
            {post.isArchived ? 'Restore' : 'Archive'}
          </Button>

          <Button
            type="button"
            variant="ghost"
            size="sm"
            aria-label="Delete post"
            onClick={() => onDelete(post)}
            className="px-2.5 text-danger hover:bg-danger-subtle"
          >
            <Trash2 aria-hidden="true" className="h-4 w-4" />
          </Button>
        </div>
      </div>
    </article>
  );
}

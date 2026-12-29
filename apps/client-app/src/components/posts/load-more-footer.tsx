'use client';

import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import type { PaginatedMeta } from '@/types/pagination.types';

export interface LoadMoreFooterProps {
  loadedCount: number;
  meta: PaginatedMeta | null;
  isLoadingMore: boolean;
  errorMessage?: string | null;
  onLoadMore: () => void;
  itemLabel?: string;
}

export function LoadMoreFooter({
  loadedCount,
  meta,
  isLoadingMore,
  errorMessage = null,
  onLoadMore,
  itemLabel = 'posts',
}: LoadMoreFooterProps) {
  if (!meta || loadedCount === 0) {
    return null;
  }

  return (
    <div className="flex flex-col items-center gap-3 py-2">
      {errorMessage ? (
        <Alert variant="error" className="w-full">
          {errorMessage}
        </Alert>
      ) : null}

      <p className="text-xs text-ink-muted">
        Showing {loadedCount} of {meta.total} {itemLabel}
      </p>

      {meta.hasNextPage ? (
        <Button
          type="button"
          variant="outline"
          size="md"
          isLoading={isLoadingMore}
          onClick={onLoadMore}
        >
          Load more {itemLabel}
        </Button>
      ) : (
        <p className="text-xs font-medium text-ink-subtle">You&apos;re all caught up.</p>
      )}
    </div>
  );
}

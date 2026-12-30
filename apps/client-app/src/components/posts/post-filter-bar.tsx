'use client';

import type { PostMediaFilter, PostSortBy, SortOrder } from '@/types/post.types';
import {
  ArrowDownWideNarrow,
  ArrowUpNarrowWide,
  Film,
  Image as ImageIcon,
  Layers,
  RotateCcw,
} from 'lucide-react';
import { useId } from 'react';

export interface PostFilterBarValue {
  sortBy?: PostSortBy;
  sortOrder: SortOrder;
  mediaType: PostMediaFilter;
}

export const DEFAULT_POST_FILTER_VALUE: PostFilterBarValue = {
  sortBy: 'updatedAt',
  sortOrder: 'desc',
  mediaType: 'all',
};

export interface PostSortOption {
  value: PostSortBy;
  label: string;
}

export const DEFAULT_POST_SORT_OPTIONS: ReadonlyArray<PostSortOption> = [
  { value: 'updatedAt', label: 'Recently updated' },
  { value: 'createdAt', label: 'Created date' },
  { value: 'likesCount', label: 'Likes' },
  { value: 'commentsCount', label: 'Comments' },
];

const MEDIA_FILTER_OPTIONS: ReadonlyArray<{
  value: PostMediaFilter;
  label: string;
  icon: typeof Layers;
}> = [
  { value: 'all', label: 'All', icon: Layers },
  { value: 'image', label: 'Photos', icon: ImageIcon },
  { value: 'video', label: 'Videos', icon: Film },
];

export interface PostFilterBarProps {
  value: PostFilterBarValue;
  onChange: (nextValue: PostFilterBarValue) => void;
  disabled?: boolean;
  defaultValue?: PostFilterBarValue;
  sortOptions?: ReadonlyArray<PostSortOption>;
  /** Optional label for the implicit backend default sort (when sortBy is omitted, e.g. "Date liked"). */
  defaultSortLabel?: string;
}

function getSortOrderLabel(sortBy: PostSortBy | undefined, sortOrder: SortOrder): string {
  const isCountSort = sortBy === 'likesCount' || sortBy === 'commentsCount';
  if (isCountSort) {
    return sortOrder === 'desc' ? 'Highest' : 'Lowest';
  }
  return sortOrder === 'desc' ? 'Newest' : 'Oldest';
}

export function PostFilterBar({
  value,
  onChange,
  disabled = false,
  defaultValue = DEFAULT_POST_FILTER_VALUE,
  sortOptions = DEFAULT_POST_SORT_OPTIONS,
  defaultSortLabel,
}: PostFilterBarProps) {
  const sortSelectId = useId();

  const hasActiveFilters =
    value.sortBy !== defaultValue.sortBy ||
    value.sortOrder !== defaultValue.sortOrder ||
    value.mediaType !== defaultValue.mediaType;

  const orderLabel = getSortOrderLabel(value.sortBy, value.sortOrder);

  return (
    <div
      role="region"
      aria-label="Sort and filter posts"
      className="flex flex-col gap-3 rounded-2xl border border-border bg-surface p-3.5 shadow-sm sm:flex-row sm:flex-wrap sm:items-center sm:justify-between"
    >
      {/* Media type filter pills */}
      <div
        role="group"
        aria-label="Filter by media type"
        className="inline-flex flex-wrap items-center gap-1 rounded-xl bg-surface-muted p-1"
      >
        {MEDIA_FILTER_OPTIONS.map((option) => {
          const Icon = option.icon;
          const isSelected = value.mediaType === option.value;

          return (
            <button
              key={option.value}
              type="button"
              disabled={disabled}
              aria-pressed={isSelected}
              onClick={() => onChange({ ...value, mediaType: option.value })}
              className={`inline-flex min-h-[34px] touch-manipulation items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${
                isSelected ? 'bg-surface text-ink shadow-sm' : 'text-ink-muted hover:text-ink'
              }`}
            >
              <Icon aria-hidden="true" className="h-3.5 w-3.5" />
              <span>{option.label}</span>
            </button>
          );
        })}
      </div>

      {/* Sort field + direction + reset */}
      <div className="flex flex-wrap items-center gap-2">
        <div className="flex items-center gap-2">
          <label htmlFor={sortSelectId} className="text-xs font-medium text-ink-muted">
            Sort
          </label>
          <select
            id={sortSelectId}
            disabled={disabled}
            value={value.sortBy ?? ''}
            onChange={(event) => {
              const rawValue = event.target.value;
              if (rawValue === '' && defaultSortLabel) {
                onChange({ ...value, sortBy: undefined });
                return;
              }
              const matchedOption = sortOptions.find((option) => option.value === rawValue);
              if (!matchedOption) {
                return;
              }
              onChange({
                ...value,
                sortBy: matchedOption.value,
              });
            }}
            className="min-h-[36px] rounded-lg border border-border-strong bg-surface px-2.5 py-1.5 text-xs font-semibold text-ink focus:border-brand focus:outline-none disabled:cursor-not-allowed disabled:opacity-50"
          >
            {defaultSortLabel ? <option value="">{defaultSortLabel}</option> : null}
            {sortOptions.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>

        <button
          type="button"
          disabled={disabled}
          aria-label={`Sort direction: ${orderLabel}. Click to toggle.`}
          onClick={() =>
            onChange({
              ...value,
              sortOrder: value.sortOrder === 'desc' ? 'asc' : 'desc',
            })
          }
          className="inline-flex min-h-[36px] touch-manipulation items-center gap-1.5 rounded-lg border border-border-strong bg-surface px-2.5 py-1.5 text-xs font-semibold text-ink transition-colors hover:bg-surface-muted disabled:cursor-not-allowed disabled:opacity-50"
        >
          {value.sortOrder === 'desc' ? (
            <ArrowDownWideNarrow aria-hidden="true" className="h-3.5 w-3.5 text-ink-muted" />
          ) : (
            <ArrowUpNarrowWide aria-hidden="true" className="h-3.5 w-3.5 text-ink-muted" />
          )}
          <span>{orderLabel}</span>
        </button>

        {hasActiveFilters ? (
          <button
            type="button"
            disabled={disabled}
            onClick={() => onChange({ ...defaultValue })}
            className="inline-flex min-h-[36px] touch-manipulation items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-ink-muted transition-colors hover:bg-surface-elevated hover:text-ink disabled:cursor-not-allowed disabled:opacity-50"
          >
            <RotateCcw aria-hidden="true" className="h-3.5 w-3.5" />
            <span>Reset</span>
          </button>
        ) : null}
      </div>
    </div>
  );
}

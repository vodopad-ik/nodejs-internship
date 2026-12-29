'use client';

import { Button } from '@/components/ui/button';
import {
  MAX_POST_MEDIA_FILES,
  MAX_UPLOAD_FILE_SIZE_MB,
  POST_MEDIA_ACCEPT_ATTRIBUTE,
  validatePostMediaFile,
} from '@/constants/media.constants';
import { ArrowLeft, ArrowRight, Film, ImagePlus, Upload, X } from 'lucide-react';
import { useId, useRef, useState, type ChangeEvent, type DragEvent, type RefObject } from 'react';

export type PostMediaDraftItem =
  | {
      key: string;
      kind: 'existing';
      assetId: string;
      previewUrl: string;
      fileName: string;
      isVideo: boolean;
    }
  | {
      key: string;
      kind: 'new';
      file: File;
      previewUrl: string;
      fileName: string;
      isVideo: boolean;
    };

export interface PostMediaUploaderProps {
  items: PostMediaDraftItem[];
  onAddFiles: (validFiles: File[]) => void;
  onRemoveItem: (key: string) => void;
  onMoveItem: (fromIndex: number, toIndex: number) => void;
  errorMessage?: string | null;
  onValidationError?: (message: string | null) => void;
  disabled?: boolean;
  uploadButtonRef?: RefObject<HTMLButtonElement>;
}

export function PostMediaUploader({
  items,
  onAddFiles,
  onRemoveItem,
  onMoveItem,
  errorMessage,
  onValidationError,
  disabled = false,
  uploadButtonRef,
}: PostMediaUploaderProps) {
  const inputId = useId();
  const helperId = `${inputId}-helper`;
  const errorId = `${inputId}-error`;
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [isDragOver, setIsDragOver] = useState(false);

  const remainingSlots = MAX_POST_MEDIA_FILES - items.length;
  const canAddMore = remainingSlots > 0 && !disabled;

  const processIncomingFiles = (incomingFiles: File[]) => {
    if (incomingFiles.length === 0 || disabled) {
      return;
    }

    if (remainingSlots <= 0) {
      onValidationError?.(`You can attach up to ${MAX_POST_MEDIA_FILES} photos or videos.`);
      return;
    }

    const validFiles: File[] = [];
    const errors: string[] = [];

    for (const file of incomingFiles) {
      const fileError = validatePostMediaFile(file);
      if (fileError) {
        errors.push(fileError);
        continue;
      }
      validFiles.push(file);
    }

    let finalError: string | null = errors[0] ?? null;

    if (validFiles.length > remainingSlots) {
      const truncatedMessage = `Maximum ${MAX_POST_MEDIA_FILES} media files allowed per post. Added ${remainingSlots} of ${validFiles.length} valid files.`;
      finalError = finalError ? `${finalError} ${truncatedMessage}` : truncatedMessage;
    }

    const acceptedFiles = validFiles.slice(0, remainingSlots);
    onValidationError?.(finalError);

    if (acceptedFiles.length > 0) {
      onAddFiles(acceptedFiles);
    }
  };

  const handleFileInputChange = (event: ChangeEvent<HTMLInputElement>) => {
    const selectedFiles = event.target.files ? Array.from(event.target.files) : [];
    event.target.value = '';
    processIncomingFiles(selectedFiles);
  };

  const handleDragOver = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    if (!canAddMore) {
      return;
    }
    setIsDragOver(true);
  };

  const handleDragLeave = (event: DragEvent<HTMLDivElement>) => {
    if (event.currentTarget.contains(event.relatedTarget as Node | null)) {
      return;
    }
    setIsDragOver(false);
  };

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setIsDragOver(false);
    if (!canAddMore) {
      return;
    }
    const droppedFiles = Array.from(event.dataTransfer.files);
    processIncomingFiles(droppedFiles);
  };

  const describedByIds = errorMessage ? `${helperId} ${errorId}` : helperId;

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between gap-2">
        <span className="text-sm font-medium text-ink">
          Photos & videos{' '}
          <span aria-hidden="true" className="text-danger">
            *
          </span>
        </span>
        <span className="text-xs font-medium text-ink-muted">
          {items.length}/{MAX_POST_MEDIA_FILES} selected
        </span>
      </div>

      <input
        ref={fileInputRef}
        id={inputId}
        type="file"
        multiple
        accept={POST_MEDIA_ACCEPT_ATTRIBUTE}
        disabled={!canAddMore}
        tabIndex={-1}
        aria-hidden="true"
        onChange={handleFileInputChange}
        className="visually-hidden"
      />

      <div
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        className={`flex flex-col items-center justify-center gap-2.5 rounded-xl border-2 border-dashed p-5 text-center transition-colors ${
          isDragOver
            ? 'border-brand bg-brand-subtle/40'
            : errorMessage
              ? 'border-danger/70 bg-danger-subtle/30'
              : 'border-border-strong bg-surface-muted/70'
        }`}
      >
        <div className="inline-flex h-11 w-11 items-center justify-center rounded-full bg-surface text-ink-muted shadow-sm">
          {items.length > 0 ? (
            <ImagePlus aria-hidden="true" className="h-5 w-5" />
          ) : (
            <Upload aria-hidden="true" className="h-5 w-5" />
          )}
        </div>

        <div>
          <p className="text-sm font-semibold text-ink">
            {items.length > 0 ? 'Add more photos or videos' : 'Drag and drop photos or videos here'}
          </p>
          <p id={helperId} className="mt-0.5 text-xs text-ink-muted">
            JPG, PNG, WebP, or MP4 · 1 to {MAX_POST_MEDIA_FILES} files · Max{' '}
            {MAX_UPLOAD_FILE_SIZE_MB} MB each
          </p>
        </div>

        <Button
          ref={uploadButtonRef}
          type="button"
          variant="outline"
          size="sm"
          disabled={!canAddMore}
          aria-describedby={describedByIds}
          onClick={() => fileInputRef.current?.click()}
        >
          {canAddMore ? 'Choose files' : 'Limit reached (10/10)'}
        </Button>
      </div>

      {errorMessage ? (
        <p id={errorId} role="alert" className="text-xs font-medium text-danger">
          {errorMessage}
        </p>
      ) : null}

      {items.length > 0 ? (
        <ul
          aria-label="Selected post media"
          className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4"
        >
          {items.map((item, index) => {
            const isFirst = index === 0;
            const isLast = index === items.length - 1;
            const isVideo = item.isVideo;

            return (
              <li
                key={item.key}
                className="group relative flex flex-col overflow-hidden rounded-xl border border-border bg-surface shadow-sm"
              >
                <div className="relative aspect-square w-full overflow-hidden bg-zinc-950">
                  {isVideo ? (
                    <video
                      src={item.previewUrl}
                      muted
                      playsInline
                      preload="metadata"
                      aria-label={`Selected video ${index + 1}: ${item.fileName}`}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={item.previewUrl}
                      alt={`Selected image ${index + 1}: ${item.fileName}`}
                      className="h-full w-full object-cover"
                    />
                  )}

                  <span className="absolute left-2 top-2 inline-flex items-center gap-1 rounded-full bg-black/70 px-2 py-0.5 text-[11px] font-semibold text-white">
                    {isVideo ? <Film aria-hidden="true" className="h-3 w-3" /> : null}
                    <span>{index + 1}</span>
                  </span>

                  <button
                    type="button"
                    disabled={disabled}
                    aria-label={`Remove ${item.fileName}`}
                    onClick={() => onRemoveItem(item.key)}
                    className="absolute right-2 top-2 inline-flex h-7 w-7 touch-manipulation items-center justify-center rounded-full bg-black/70 text-white transition-colors hover:bg-danger disabled:opacity-50"
                  >
                    <X aria-hidden="true" className="h-4 w-4" />
                  </button>
                </div>

                {items.length > 1 ? (
                  <div className="flex items-center justify-between border-t border-border bg-surface px-1.5 py-1">
                    <button
                      type="button"
                      disabled={disabled || isFirst}
                      aria-label={`Move item ${index + 1} earlier`}
                      onClick={() => onMoveItem(index, index - 1)}
                      className="inline-flex h-7 w-7 touch-manipulation items-center justify-center rounded-md text-ink-muted transition-colors hover:bg-surface-elevated hover:text-ink disabled:cursor-not-allowed disabled:opacity-35"
                    >
                      <ArrowLeft aria-hidden="true" className="h-3.5 w-3.5" />
                    </button>
                    <span className="max-w-[70px] truncate text-[11px] text-ink-muted">
                      {item.fileName}
                    </span>
                    <button
                      type="button"
                      disabled={disabled || isLast}
                      aria-label={`Move item ${index + 1} later`}
                      onClick={() => onMoveItem(index, index + 1)}
                      className="inline-flex h-7 w-7 touch-manipulation items-center justify-center rounded-md text-ink-muted transition-colors hover:bg-surface-elevated hover:text-ink disabled:cursor-not-allowed disabled:opacity-35"
                    >
                      <ArrowRight aria-hidden="true" className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ) : null}
              </li>
            );
          })}
        </ul>
      ) : null}
    </div>
  );
}

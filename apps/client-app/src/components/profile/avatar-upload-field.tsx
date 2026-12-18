'use client';

import { Avatar } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import {
  AVATAR_ACCEPT_ATTRIBUTE,
  MAX_AVATAR_FILE_SIZE_MB,
  validateAvatarFile,
} from '@/constants/media.constants';
import { Camera, Trash2 } from 'lucide-react';
import { useEffect, useId, useRef, useState, type ChangeEvent } from 'react';

export interface AvatarUploadFieldProps {
  selectedFile: File | null;
  onFileSelect: (file: File | null) => void;
  currentAvatarUrl?: string | null;
  onRemoveCurrent?: () => void;
  fallbackText?: string | null;
  label?: string;
  disabled?: boolean;
}

export function AvatarUploadField({
  selectedFile,
  onFileSelect,
  currentAvatarUrl = null,
  onRemoveCurrent,
  fallbackText,
  label = 'Profile photo',
  disabled = false,
}: AvatarUploadFieldProps) {
  const inputId = useId();
  const helperId = `${inputId}-helper`;
  const errorId = `${inputId}-error`;
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [validationError, setValidationError] = useState<string | null>(null);

  useEffect(() => {
    if (!selectedFile) {
      setPreviewUrl(null);
      return;
    }

    const objectUrl = URL.createObjectURL(selectedFile);
    setPreviewUrl(objectUrl);

    return () => {
      URL.revokeObjectURL(objectUrl);
    };
  }, [selectedFile]);

  const displayedAvatarUrl = previewUrl ?? currentAvatarUrl;
  const hasAvatar = Boolean(displayedAvatarUrl);
  const canRemove = Boolean(selectedFile || (currentAvatarUrl && onRemoveCurrent));

  const handleInputChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0] ?? null;
    event.target.value = '';

    if (!file) {
      return;
    }

    const error = validateAvatarFile(file);
    if (error) {
      setValidationError(error);
      return;
    }

    setValidationError(null);
    onFileSelect(file);
  };

  const handleRemove = () => {
    setValidationError(null);
    if (selectedFile) {
      onFileSelect(null);
      return;
    }
    onRemoveCurrent?.();
  };

  return (
    <div className="flex flex-col gap-2 rounded-xl border border-border bg-surface-muted/60 p-4">
      <div className="flex flex-col items-center gap-4 sm:flex-row">
        <Avatar
          src={displayedAvatarUrl}
          alt={label}
          fallbackText={fallbackText || 'User'}
          size="xl"
          hasRing={hasAvatar}
        />

        <div className="flex flex-1 flex-col items-center gap-2 text-center sm:items-start sm:text-left">
          <div>
            <p className="text-sm font-semibold text-ink">{label}</p>
            <p id={helperId} className="text-xs text-ink-muted">
              JPG, PNG, or WebP · Max {MAX_AVATAR_FILE_SIZE_MB} MB
            </p>
          </div>

          <input
            ref={fileInputRef}
            id={inputId}
            type="file"
            accept={AVATAR_ACCEPT_ATTRIBUTE}
            disabled={disabled}
            tabIndex={-1}
            aria-hidden="true"
            onChange={handleInputChange}
            className="visually-hidden"
          />

          <div className="flex flex-wrap items-center justify-center gap-2 sm:justify-start">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={disabled}
              aria-describedby={validationError ? `${helperId} ${errorId}` : helperId}
              leftIcon={<Camera className="h-4 w-4" />}
              onClick={() => fileInputRef.current?.click()}
            >
              {hasAvatar ? 'Change photo' : 'Upload photo'}
            </Button>

            {canRemove ? (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                disabled={disabled}
                leftIcon={<Trash2 className="h-4 w-4 text-danger" />}
                onClick={handleRemove}
                className="text-danger hover:bg-danger-subtle"
              >
                Remove
              </Button>
            ) : null}
          </div>
        </div>
      </div>

      {validationError ? (
        <p id={errorId} role="alert" className="text-xs font-medium text-danger">
          {validationError}
        </p>
      ) : null}
    </div>
  );
}

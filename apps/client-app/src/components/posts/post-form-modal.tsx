'use client';

import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { ModalDialog } from '@/components/ui/modal-dialog';
import { Textarea } from '@/components/ui/textarea';
import {
  MAX_POST_CAPTION_LENGTH,
  MAX_POST_MEDIA_FILES,
  MIN_POST_MEDIA_FILES,
  isVideoAsset,
} from '@/constants/media.constants';
import { extractErrorMessage } from '@/lib/api/api-error';
import { assetsApi } from '@/lib/api/assets.api';
import { postsApi } from '@/lib/api/posts.api';
import { postCaptionFormSchema, type PostCaptionFormValues } from '@/lib/validations/post.schema';
import type { PostItem } from '@/types/post.types';
import { zodResolver } from '@hookform/resolvers/zod';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import { PostMediaUploader, type PostMediaDraftItem } from './post-media-uploader';

export interface PostFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSaved: (post: PostItem) => void;
  initialPost?: PostItem | null;
}

function createDraftKey(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `media-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

function buildInitialMediaItems(post?: PostItem | null): PostMediaDraftItem[] {
  if (!post) {
    return [];
  }

  return [...post.postAssets]
    .sort((a, b) => a.orderIndex - b.orderIndex)
    .map((relation) => ({
      key: `existing-${relation.assetId}`,
      kind: 'existing',
      assetId: relation.assetId,
      previewUrl: relation.asset.filePath,
      fileName: relation.asset.fileName,
      isVideo: isVideoAsset(relation.asset.fileType, relation.asset.filePath),
    }));
}

export function PostFormModal({
  isOpen,
  onClose,
  onSaved,
  initialPost = null,
}: PostFormModalProps) {
  const isEditMode = Boolean(initialPost);
  const uploadButtonRef = useRef<HTMLButtonElement | null>(null);
  const createdObjectUrlsRef = useRef<Set<string>>(new Set());

  const [mediaItems, setMediaItems] = useState<PostMediaDraftItem[]>([]);
  const [mediaError, setMediaError] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    watch,
    formState: { errors },
  } = useForm<PostCaptionFormValues>({
    resolver: zodResolver(postCaptionFormSchema),
    mode: 'onBlur',
    reValidateMode: 'onChange',
    defaultValues: {
      content: initialPost?.content ?? '',
    },
  });

  const captionValue = watch('content') ?? '';

  const revokeAllObjectUrls = useCallback(() => {
    createdObjectUrlsRef.current.forEach((url) => {
      URL.revokeObjectURL(url);
    });
    createdObjectUrlsRef.current.clear();
  }, []);

  useEffect(() => {
    if (!isOpen) {
      revokeAllObjectUrls();
      setMediaItems([]);
      setMediaError(null);
      setSubmitError(null);
      return;
    }

    revokeAllObjectUrls();
    setMediaItems(buildInitialMediaItems(initialPost));
    setMediaError(null);
    setSubmitError(null);
    reset({
      content: initialPost?.content ?? '',
    });
  }, [isOpen, initialPost, reset, revokeAllObjectUrls]);

  useEffect(() => {
    return () => {
      revokeAllObjectUrls();
    };
  }, [revokeAllObjectUrls]);

  const handleAddFiles = (validFiles: File[]) => {
    const newItems: PostMediaDraftItem[] = validFiles.map((file) => {
      const previewUrl = URL.createObjectURL(file);
      createdObjectUrlsRef.current.add(previewUrl);

      return {
        key: createDraftKey(),
        kind: 'new',
        file,
        previewUrl,
        fileName: file.name,
        isVideo: isVideoAsset(file.type, file.name),
      };
    });

    setMediaItems((prev) => [...prev, ...newItems]);
  };

  const handleRemoveItem = (key: string) => {
    setMediaItems((prev) => {
      const target = prev.find((item) => item.key === key);
      if (target?.kind === 'new') {
        URL.revokeObjectURL(target.previewUrl);
        createdObjectUrlsRef.current.delete(target.previewUrl);
      }
      return prev.filter((item) => item.key !== key);
    });
    setMediaError(null);
  };

  const handleMoveItem = (fromIndex: number, toIndex: number) => {
    setMediaItems((prev) => {
      if (toIndex < 0 || toIndex >= prev.length || fromIndex === toIndex) {
        return prev;
      }
      const next = [...prev];
      const [moved] = next.splice(fromIndex, 1);
      if (!moved) {
        return prev;
      }
      next.splice(toIndex, 0, moved);
      return next;
    });
  };

  const handleSafeClose = () => {
    if (isSubmitting) {
      return;
    }
    onClose();
  };

  const onSubmit = async (values: PostCaptionFormValues) => {
    if (mediaItems.length < MIN_POST_MEDIA_FILES) {
      setMediaError('Please attach at least 1 photo or video.');
      uploadButtonRef.current?.focus();
      return;
    }

    if (mediaItems.length > MAX_POST_MEDIA_FILES) {
      setMediaError(`A post can include at most ${MAX_POST_MEDIA_FILES} media files.`);
      uploadButtonRef.current?.focus();
      return;
    }

    setSubmitError(null);
    setMediaError(null);
    setIsSubmitting(true);

    try {
      const newMediaDrafts = mediaItems.filter(
        (item): item is Extract<PostMediaDraftItem, { kind: 'new' }> => item.kind === 'new',
      );

      const uploadedIdsByKey = new Map<string, string>();
      if (newMediaDrafts.length > 0) {
        const uploadedAssets = await assetsApi.uploadFiles(
          newMediaDrafts.map((draft) => draft.file),
        );
        if (uploadedAssets.length !== newMediaDrafts.length) {
          throw new Error('Some media files failed to upload. Please try again.');
        }
        for (let index = 0; index < newMediaDrafts.length; index += 1) {
          const draft = newMediaDrafts[index];
          const uploadedAsset = uploadedAssets[index];
          if (!draft || !uploadedAsset) {
            throw new Error('Some media files failed to upload. Please try again.');
          }
          uploadedIdsByKey.set(draft.key, uploadedAsset.id);
        }
      }

      const orderedAssetIds = mediaItems.map((item) => {
        if (item.kind === 'existing') {
          return item.assetId;
        }
        const uploadedId = uploadedIdsByKey.get(item.key);
        if (!uploadedId) {
          throw new Error('Failed to map uploaded media assets.');
        }
        return uploadedId;
      });

      const savedPost =
        isEditMode && initialPost
          ? await postsApi.update(initialPost.id, {
              content: values.content,
              assetIds: orderedAssetIds,
            })
          : await postsApi.create({
              content: values.content,
              assetIds: orderedAssetIds,
            });

      onSaved(savedPost);
      onClose();
    } catch (error) {
      setSubmitError(
        extractErrorMessage(
          error,
          isEditMode ? 'Failed to update post. Please try again.' : 'Failed to create post.',
        ),
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <ModalDialog
      isOpen={isOpen}
      onClose={handleSafeClose}
      closeOnBackdrop={!isSubmitting}
      maxWidthClassName="max-w-2xl"
      title={isEditMode ? 'Edit post' : 'Create new post'}
      description={
        isEditMode
          ? 'Update your caption or add, remove, and reorder photos and videos.'
          : 'Share up to 10 photos or videos along with a caption.'
      }
    >
      <form
        noValidate
        onSubmit={handleSubmit(onSubmit)}
        className="flex max-h-[75vh] flex-col gap-5 overflow-y-auto pr-1"
      >
        <PostMediaUploader
          items={mediaItems}
          onAddFiles={handleAddFiles}
          onRemoveItem={handleRemoveItem}
          onMoveItem={handleMoveItem}
          errorMessage={mediaError}
          onValidationError={setMediaError}
          disabled={isSubmitting}
          uploadButtonRef={uploadButtonRef}
        />

        <Textarea
          label="Caption"
          required
          rows={4}
          maxLength={MAX_POST_CAPTION_LENGTH}
          currentLength={captionValue.length}
          placeholder="Write a caption... Use @username to mention someone"
          helperText="Supports @username mentions."
          errorMessage={errors.content?.message}
          disabled={isSubmitting}
          {...register('content')}
        />

        {submitError ? <Alert variant="error">{submitError}</Alert> : null}

        <div className="flex flex-col-reverse justify-end gap-2.5 border-t border-border pt-4 sm:flex-row">
          <Button
            type="button"
            variant="outline"
            size="md"
            disabled={isSubmitting}
            onClick={handleSafeClose}
          >
            Cancel
          </Button>
          <Button type="submit" variant="primary" size="md" isLoading={isSubmitting}>
            {isEditMode ? 'Save changes' : 'Publish post'}
          </Button>
        </div>
      </form>
    </ModalDialog>
  );
}

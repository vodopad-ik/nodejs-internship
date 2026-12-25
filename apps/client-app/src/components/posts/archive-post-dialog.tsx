'use client';

import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { ModalDialog } from '@/components/ui/modal-dialog';
import { extractErrorMessage } from '@/lib/api/api-error';
import { postsApi } from '@/lib/api/posts.api';
import type { PostItem } from '@/types/post.types';
import { useEffect, useState } from 'react';

export interface ArchivePostDialogProps {
  post: PostItem | null;
  onClose: () => void;
  onUpdated: (post: PostItem) => void;
}

export function ArchivePostDialog({ post, onClose, onUpdated }: ArchivePostDialogProps) {
  const isOpen = Boolean(post);
  const isRestoring = Boolean(post?.isArchived);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) {
      setErrorMessage(null);
    }
  }, [isOpen]);

  const handleSafeClose = () => {
    if (isSubmitting) {
      return;
    }
    onClose();
  };

  const handleConfirm = async () => {
    if (!post) {
      return;
    }

    setErrorMessage(null);
    setIsSubmitting(true);

    try {
      const updatedPost = isRestoring
        ? await postsApi.unarchive(post.id)
        : await postsApi.archive(post.id);

      onUpdated(updatedPost);
      onClose();
    } catch (error) {
      setErrorMessage(
        extractErrorMessage(
          error,
          isRestoring ? 'Failed to restore post.' : 'Failed to archive post.',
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
      title={isRestoring ? 'Restore post from archive?' : 'Archive post?'}
      description={
        isRestoring
          ? 'This post will become visible on your profile and eligible for followers’ feeds again.'
          : 'Archived posts are hidden from other users and removed from feeds. Only you can see them in your Archive.'
      }
    >
      <div className="flex flex-col gap-4">
        {errorMessage ? <Alert variant="error">{errorMessage}</Alert> : null}

        <div className="flex flex-col-reverse justify-end gap-2.5 sm:flex-row">
          <Button
            type="button"
            variant="outline"
            size="md"
            disabled={isSubmitting}
            onClick={handleSafeClose}
            autoFocus
          >
            Cancel
          </Button>
          <Button
            type="button"
            variant="primary"
            size="md"
            isLoading={isSubmitting}
            onClick={handleConfirm}
          >
            {isRestoring ? 'Restore post' : 'Archive post'}
          </Button>
        </div>
      </div>
    </ModalDialog>
  );
}

'use client';

import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { ModalDialog } from '@/components/ui/modal-dialog';
import { extractErrorMessage } from '@/lib/api/api-error';
import { postsApi } from '@/lib/api/posts.api';
import type { PostItem } from '@/types/post.types';
import { useEffect, useState } from 'react';

export interface DeletePostDialogProps {
  post: PostItem | null;
  onClose: () => void;
  onDeleted: (postId: string) => void;
}

export function DeletePostDialog({ post, onClose, onDeleted }: DeletePostDialogProps) {
  const isOpen = Boolean(post);
  const [isDeleting, setIsDeleting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) {
      setErrorMessage(null);
    }
  }, [isOpen]);

  const handleSafeClose = () => {
    if (isDeleting) {
      return;
    }
    onClose();
  };

  const handleConfirmDelete = async () => {
    if (!post) {
      return;
    }

    setErrorMessage(null);
    setIsDeleting(true);

    try {
      await postsApi.remove(post.id);
      onDeleted(post.id);
      onClose();
    } catch (error) {
      setErrorMessage(extractErrorMessage(error, 'Failed to delete post. Please try again.'));
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <ModalDialog
      isOpen={isOpen}
      onClose={handleSafeClose}
      closeOnBackdrop={!isDeleting}
      title="Delete post?"
      description="This action permanently removes the post, its likes, and its comments."
    >
      <div className="flex flex-col gap-4">
        {post?.content ? (
          <p className="line-clamp-2 rounded-xl border border-border bg-surface-muted p-3 text-xs text-ink-muted">
            &ldquo;{post.content}&rdquo;
          </p>
        ) : null}

        {errorMessage ? <Alert variant="error">{errorMessage}</Alert> : null}

        <div className="flex flex-col-reverse justify-end gap-2.5 sm:flex-row">
          <Button
            type="button"
            variant="outline"
            size="md"
            disabled={isDeleting}
            onClick={handleSafeClose}
            autoFocus
          >
            Cancel
          </Button>
          <Button
            type="button"
            variant="danger"
            size="md"
            isLoading={isDeleting}
            onClick={handleConfirmDelete}
          >
            Delete post
          </Button>
        </div>
      </div>
    </ModalDialog>
  );
}

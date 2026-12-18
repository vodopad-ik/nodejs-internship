'use client';

import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { ModalDialog } from '@/components/ui/modal-dialog';

export interface DeleteProfileDialogProps {
  isOpen: boolean;
  isDeleting: boolean;
  errorMessage: string | null;
  onClose: () => void;
  onConfirmDelete: () => void;
}

export function DeleteProfileDialog({
  isOpen,
  isDeleting,
  errorMessage,
  onClose,
  onConfirmDelete,
}: DeleteProfileDialogProps) {
  return (
    <ModalDialog
      isOpen={isOpen}
      onClose={onClose}
      closeOnBackdrop={!isDeleting}
      title="Delete your profile?"
      description="Your profile will be hidden immediately and scheduled for permanent deletion in 30 days."
    >
      <div className="flex flex-col gap-4">
        <div className="rounded-xl border border-border bg-surface-muted p-3.5 text-xs text-ink-muted">
          Changed your mind later? Simply sign back into your account within{' '}
          <span className="font-semibold text-ink">30 days</span> to restore your profile and data.
          After 30 days, your account can no longer be recovered.
        </div>

        {errorMessage ? <Alert variant="error">{errorMessage}</Alert> : null}

        <div className="flex flex-col-reverse justify-end gap-2.5 sm:flex-row">
          <Button
            type="button"
            variant="outline"
            size="md"
            disabled={isDeleting}
            onClick={onClose}
            autoFocus
          >
            Cancel
          </Button>
          <Button
            type="button"
            variant="danger"
            size="md"
            isLoading={isDeleting}
            onClick={onConfirmDelete}
          >
            Delete profile
          </Button>
        </div>
      </div>
    </ModalDialog>
  );
}

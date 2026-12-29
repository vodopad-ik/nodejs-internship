'use client';

import { X } from 'lucide-react';
import { useEffect, useId, useRef, type PointerEvent, type ReactNode } from 'react';

export interface ModalDialogProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  closeOnBackdrop?: boolean;
  /** When false, Esc, the close button and backdrop clicks are ignored (e.g. while a request is pending). */
  isDismissible?: boolean;
  maxWidthClassName?: string;
  children: ReactNode;
}

export function ModalDialog({
  isOpen,
  onClose,
  title,
  description,
  closeOnBackdrop = true,
  isDismissible = true,
  maxWidthClassName = 'max-w-lg',
  children,
}: ModalDialogProps) {
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const pressedOutsideRef = useRef(false);
  const onCloseRef = useRef(onClose);
  const isOpenRef = useRef(isOpen);
  const isDismissibleRef = useRef(isDismissible);
  const titleId = useId();
  const descriptionId = useId();

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    isDismissibleRef.current = isDismissible;
  }, [isDismissible]);

  useEffect(() => {
    const dialog = dialogRef.current;
    isOpenRef.current = isOpen;
    if (!dialog) {
      return;
    }

    if (isOpen && !dialog.open) {
      dialog.showModal();
    } else if (!isOpen && dialog.open) {
      dialog.close();
    }
  }, [isOpen]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) {
      return;
    }

    const handleCancel = (event: Event) => {
      if (!isDismissibleRef.current) {
        event.preventDefault();
      }
    };

    const handleNativeClose = () => {
      dialog.returnValue = '';
      // Browsers may close the dialog on a repeated Esc even if `cancel` was prevented
      if (isOpenRef.current && !isDismissibleRef.current) {
        dialog.showModal();
        return;
      }
      onCloseRef.current();
    };

    dialog.addEventListener('cancel', handleCancel);
    dialog.addEventListener('close', handleNativeClose);
    return () => {
      dialog.removeEventListener('cancel', handleCancel);
      dialog.removeEventListener('close', handleNativeClose);
    };
  }, []);

  const isOutsideBounds = (event: PointerEvent<HTMLDialogElement>): boolean => {
    const dialog = dialogRef.current;
    if (!dialog) {
      return false;
    }
    const rect = dialog.getBoundingClientRect();
    return (
      event.clientX < rect.left ||
      event.clientX > rect.right ||
      event.clientY < rect.top ||
      event.clientY > rect.bottom
    );
  };

  const handlePointerDown = (event: PointerEvent<HTMLDialogElement>) => {
    if (!closeOnBackdrop || !isDismissible) {
      return;
    }
    pressedOutsideRef.current = isOutsideBounds(event);
  };

  const handlePointerUp = (event: PointerEvent<HTMLDialogElement>) => {
    if (!closeOnBackdrop || !isDismissible) {
      pressedOutsideRef.current = false;
      return;
    }
    if (pressedOutsideRef.current && isOutsideBounds(event)) {
      dialogRef.current?.close();
    }
    pressedOutsideRef.current = false;
  };

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      aria-describedby={description ? descriptionId : undefined}
      onPointerDown={handlePointerDown}
      onPointerUp={handlePointerUp}
      className={`w-[calc(100%-2rem)] ${maxWidthClassName} rounded-2xl border border-border bg-surface p-0 text-ink shadow-2xl`}
    >
      <div className="flex items-center justify-between border-b border-border px-5 py-4">
        <h1 id={titleId} className="text-lg font-bold text-ink">
          {title}
        </h1>
        <button
          type="button"
          aria-label="Close dialog"
          disabled={!isDismissible}
          onClick={() => dialogRef.current?.close()}
          className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-ink-muted transition-colors hover:bg-surface-elevated hover:text-ink disabled:cursor-not-allowed disabled:opacity-50"
        >
          <X aria-hidden="true" className="h-5 w-5" />
        </button>
      </div>

      <div className="p-5">
        {description ? (
          <p id={descriptionId} className="mb-4 text-sm text-ink-muted">
            {description}
          </p>
        ) : null}
        {children}
      </div>
    </dialog>
  );
}

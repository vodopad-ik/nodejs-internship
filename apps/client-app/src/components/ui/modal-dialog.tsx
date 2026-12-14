'use client';

import { X } from 'lucide-react';
import { useEffect, useId, useRef, type PointerEvent, type ReactNode } from 'react';

export interface ModalDialogProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  closeOnBackdrop?: boolean;
  maxWidthClassName?: string;
  children: ReactNode;
}

export function ModalDialog({
  isOpen,
  onClose,
  title,
  description,
  closeOnBackdrop = true,
  maxWidthClassName = 'max-w-lg',
  children,
}: ModalDialogProps) {
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const pressedOutsideRef = useRef(false);
  const onCloseRef = useRef(onClose);
  const titleId = useId();
  const descriptionId = useId();

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    const dialog = dialogRef.current;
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

    const handleNativeClose = () => {
      dialog.returnValue = '';
      onCloseRef.current();
    };

    dialog.addEventListener('close', handleNativeClose);
    return () => {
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
    if (!closeOnBackdrop) {
      return;
    }
    pressedOutsideRef.current = isOutsideBounds(event);
  };

  const handlePointerUp = (event: PointerEvent<HTMLDialogElement>) => {
    if (!closeOnBackdrop) {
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
          onClick={() => dialogRef.current?.close()}
          className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-ink-muted transition-colors hover:bg-surface-elevated hover:text-ink"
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

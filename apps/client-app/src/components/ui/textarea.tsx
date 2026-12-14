import { forwardRef, useId, type TextareaHTMLAttributes } from 'react';

export interface TextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  label: string;
  helperText?: string;
  errorMessage?: string;
  currentLength?: number;
}

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(function Textarea(
  {
    id,
    label,
    helperText,
    errorMessage,
    currentLength,
    maxLength,
    required,
    disabled,
    rows = 4,
    className = '',
    ...rest
  },
  ref,
) {
  const generatedId = useId();
  const textareaId = id ?? generatedId;
  const helperId = `${textareaId}-helper`;
  const errorId = `${textareaId}-error`;

  const describedByIds: string[] = [];
  if (helperText) {
    describedByIds.push(helperId);
  }
  if (errorMessage) {
    describedByIds.push(errorId);
  }

  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-center justify-between gap-2">
        <label htmlFor={textareaId} className="text-sm font-medium text-ink">
          {label}
          {required ? (
            <span aria-hidden="true" className="ml-0.5 text-danger">
              *
            </span>
          ) : null}
        </label>
        {typeof maxLength === 'number' && typeof currentLength === 'number' ? (
          <span className="text-xs text-ink-muted">
            {currentLength}/{maxLength}
          </span>
        ) : null}
      </div>

      <textarea
        ref={ref}
        id={textareaId}
        rows={rows}
        maxLength={maxLength}
        required={required}
        disabled={disabled}
        aria-invalid={errorMessage ? 'true' : undefined}
        aria-describedby={describedByIds.length > 0 ? describedByIds.join(' ') : undefined}
        className={`w-full rounded-xl border bg-surface px-3.5 py-2.5 text-base text-ink transition-colors placeholder:text-ink-subtle disabled:cursor-not-allowed disabled:bg-surface-elevated disabled:text-ink-muted ${
          errorMessage
            ? 'border-danger focus-visible:outline-danger'
            : 'border-border-strong hover:border-zinc-400'
        } ${className}`}
        {...rest}
      />

      {errorMessage ? (
        <p id={errorId} className="text-xs font-medium text-danger">
          {errorMessage}
        </p>
      ) : helperText ? (
        <p id={helperId} className="text-xs text-ink-muted">
          {helperText}
        </p>
      ) : null}
    </div>
  );
});

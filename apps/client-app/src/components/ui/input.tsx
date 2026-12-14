'use client';

import { Eye, EyeOff } from 'lucide-react';
import { forwardRef, useId, useState, type InputHTMLAttributes } from 'react';

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string;
  helperText?: string;
  errorMessage?: string;
  enablePasswordToggle?: boolean;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(function Input(
  {
    id,
    label,
    type = 'text',
    helperText,
    errorMessage,
    enablePasswordToggle = false,
    required,
    disabled,
    className = '',
    ...rest
  },
  ref,
) {
  const generatedId = useId();
  const inputId = id ?? generatedId;
  const helperId = `${inputId}-helper`;
  const errorId = `${inputId}-error`;
  const warningId = `${inputId}-pw-warning`;

  const [isPasswordVisible, setIsPasswordVisible] = useState(false);

  const isPasswordField = type === 'password' && enablePasswordToggle;
  const resolvedType = isPasswordField && isPasswordVisible ? 'text' : type;

  const describedByIds: string[] = [];
  if (helperText) {
    describedByIds.push(helperId);
  }
  if (errorMessage) {
    describedByIds.push(errorId);
  }

  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={inputId} className="text-sm font-medium text-ink">
        {label}
        {required ? (
          <span aria-hidden="true" className="ml-0.5 text-danger">
            *
          </span>
        ) : null}
      </label>

      <div className="relative">
        <input
          ref={ref}
          id={inputId}
          type={resolvedType}
          required={required}
          disabled={disabled}
          aria-invalid={errorMessage ? 'true' : undefined}
          aria-describedby={describedByIds.length > 0 ? describedByIds.join(' ') : undefined}
          className={`min-h-[46px] w-full rounded-xl border bg-surface px-3.5 py-2.5 text-base text-ink transition-colors placeholder:text-ink-subtle disabled:cursor-not-allowed disabled:bg-surface-elevated disabled:text-ink-muted ${
            errorMessage
              ? 'border-danger focus-visible:outline-danger'
              : 'border-border-strong hover:border-zinc-400'
          } ${isPasswordField ? 'pr-11' : ''} ${className}`}
          {...rest}
        />

        {isPasswordField ? (
          <>
            <button
              type="button"
              aria-pressed={isPasswordVisible}
              aria-label={isPasswordVisible ? 'Hide password' : 'Show password'}
              aria-describedby={warningId}
              onClick={() => setIsPasswordVisible((prev) => !prev)}
              className="absolute inset-y-1 right-1.5 inline-flex w-9 items-center justify-center rounded-lg text-ink-muted transition-colors hover:bg-surface-elevated hover:text-ink"
            >
              {isPasswordVisible ? (
                <EyeOff aria-hidden="true" className="h-4 w-4" />
              ) : (
                <Eye aria-hidden="true" className="h-4 w-4" />
              )}
            </button>
            <span id={warningId} className="visually-hidden">
              Warning: toggling this will display your password on the screen.
            </span>
          </>
        ) : null}
      </div>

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

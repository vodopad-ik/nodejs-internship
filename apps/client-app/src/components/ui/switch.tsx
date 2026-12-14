import { forwardRef, useId, type InputHTMLAttributes } from 'react';

export interface SwitchProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type'> {
  label: string;
  description?: string;
}

export const Switch = forwardRef<HTMLInputElement, SwitchProps>(function Switch(
  { id, label, description, disabled, className = '', ...rest },
  ref,
) {
  const generatedId = useId();
  const switchId = id ?? generatedId;
  const descriptionId = `${switchId}-desc`;

  return (
    <div
      className={`flex items-start justify-between gap-4 rounded-xl border border-border bg-surface p-4 ${className}`}
    >
      <div className="flex flex-col gap-0.5">
        <label htmlFor={switchId} className="cursor-pointer text-sm font-semibold text-ink">
          {label}
        </label>
        {description ? (
          <p id={descriptionId} className="text-xs text-ink-muted">
            {description}
          </p>
        ) : null}
      </div>

      <div className="relative inline-flex shrink-0 items-center">
        <input
          ref={ref}
          id={switchId}
          type="checkbox"
          disabled={disabled}
          aria-describedby={description ? descriptionId : undefined}
          className="peer h-6 w-11 cursor-pointer appearance-none rounded-full bg-zinc-300 transition-colors checked:bg-brand disabled:cursor-not-allowed disabled:opacity-50"
          {...rest}
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute left-0.5 top-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform peer-checked:translate-x-5"
        />
      </div>
    </div>
  );
});

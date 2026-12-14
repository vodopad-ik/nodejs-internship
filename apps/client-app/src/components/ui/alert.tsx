import { AlertCircle, CheckCircle2, Info } from 'lucide-react';
import type { ReactNode } from 'react';

export type AlertVariant = 'error' | 'success' | 'info';

export interface AlertProps {
  variant?: AlertVariant;
  title?: string;
  children: ReactNode;
  className?: string;
}

const VARIANT_STYLES: Record<
  AlertVariant,
  { container: string; icon: typeof AlertCircle; role: 'alert' | 'status' }
> = {
  error: {
    container: 'border-danger/30 bg-danger-subtle text-red-900',
    icon: AlertCircle,
    role: 'alert',
  },
  success: {
    container: 'border-emerald-300 bg-emerald-50 text-emerald-900',
    icon: CheckCircle2,
    role: 'status',
  },
  info: {
    container: 'border-brand/30 bg-brand-subtle text-sky-950',
    icon: Info,
    role: 'status',
  },
};

export function Alert({ variant = 'info', title, children, className = '' }: AlertProps) {
  const config = VARIANT_STYLES[variant];
  const Icon = config.icon;

  return (
    <div
      role={config.role}
      aria-live={config.role === 'alert' ? 'assertive' : 'polite'}
      className={`flex items-start gap-3 rounded-xl border px-4 py-3 text-sm ${config.container} ${className}`}
    >
      <Icon aria-hidden="true" className="mt-0.5 h-5 w-5 shrink-0" />
      <div className="min-w-0 flex-1">
        {title ? <p className="font-semibold">{title}</p> : null}
        <div className={title ? 'mt-0.5' : ''}>{children}</div>
      </div>
    </div>
  );
}

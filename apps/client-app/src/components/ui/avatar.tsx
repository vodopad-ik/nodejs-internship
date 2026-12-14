export type AvatarSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl' | '2xl';

export interface AvatarProps {
  src?: string | null;
  alt: string;
  fallbackText?: string | null;
  size?: AvatarSize;
  hasRing?: boolean;
  className?: string;
}

const SIZE_CLASSES: Record<AvatarSize, { box: string; text: string }> = {
  xs: { box: 'h-7 w-7', text: 'text-xs' },
  sm: { box: 'h-9 w-9', text: 'text-xs' },
  md: { box: 'h-11 w-11', text: 'text-sm' },
  lg: { box: 'h-16 w-16', text: 'text-lg' },
  xl: { box: 'h-24 w-24', text: 'text-2xl' },
  '2xl': { box: 'h-32 w-32', text: 'text-3xl' },
};

function getInitials(text: string | null | undefined, alt: string): string {
  const source = (text || alt || 'U').trim().replace(/^@/, '');
  if (!source) {
    return 'U';
  }
  const parts = source.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0]?.[0] ?? ''}${parts[1]?.[0] ?? ''}`.toUpperCase();
  }
  return source.slice(0, 2).toUpperCase();
}

export function Avatar({
  src,
  alt,
  fallbackText,
  size = 'md',
  hasRing = false,
  className = '',
}: AvatarProps) {
  const dimensions = SIZE_CLASSES[size];
  const initials = getInitials(fallbackText, alt);

  const inner = (
    <span
      className={`relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full border border-border bg-gradient-to-br from-sky-100 via-indigo-50 to-rose-100 font-semibold text-ink ${dimensions.box} ${dimensions.text}`}
    >
      {src ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={src} alt={alt} className="h-full w-full object-cover" />
      ) : (
        <span aria-hidden="true">{initials}</span>
      )}
    </span>
  );

  if (!hasRing) {
    return <span className={`inline-flex ${className}`}>{inner}</span>;
  }

  return (
    <span
      className={`inline-flex rounded-full bg-gradient-to-tr from-amber-400 via-pink-500 to-purple-600 p-[2.5px] ${className}`}
    >
      <span className="inline-flex rounded-full bg-surface p-[2px]">{inner}</span>
    </span>
  );
}

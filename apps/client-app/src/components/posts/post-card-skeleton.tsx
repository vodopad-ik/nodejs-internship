export function PostCardSkeleton() {
  return (
    <div
      aria-hidden="true"
      className="animate-pulse overflow-hidden rounded-2xl border border-border bg-surface shadow-sm"
    >
      <div className="flex items-center gap-3 px-4 py-3">
        <div className="h-9 w-9 shrink-0 rounded-full bg-surface-elevated" />
        <div className="flex flex-1 flex-col gap-1.5">
          <div className="h-3.5 w-32 rounded bg-surface-elevated" />
          <div className="h-3 w-24 rounded bg-surface-elevated" />
        </div>
      </div>

      <div className="aspect-square w-full bg-surface-elevated" />

      <div className="flex flex-col gap-2.5 px-4 py-3.5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="h-7 w-14 rounded-lg bg-surface-elevated" />
            <div className="h-7 w-14 rounded-lg bg-surface-elevated" />
          </div>
          <div className="h-7 w-16 rounded-lg bg-surface-elevated" />
        </div>
        <div className="h-3.5 w-3/4 rounded bg-surface-elevated" />
        <div className="h-3.5 w-1/2 rounded bg-surface-elevated" />
      </div>
    </div>
  );
}

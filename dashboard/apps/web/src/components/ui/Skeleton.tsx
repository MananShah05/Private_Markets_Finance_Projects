import clsx from "clsx";

export function Skeleton({ className, style }: { className?: string; style?: React.CSSProperties }) {
  return (
    <div
      className={clsx(
        "animate-pulse rounded-md bg-gray-200/70 dark:bg-white/[0.06]",
        className,
      )}
      style={style}
    />
  );
}

export function KpiCardSkeleton() {
  return (
    <div className="rounded-2xl border border-border dark:border-border-dark bg-panel dark:bg-panel-dark p-5 shadow-card">
      <Skeleton className="h-3 w-24 mb-3" />
      <Skeleton className="h-7 w-32 mb-2" />
      <Skeleton className="h-3 w-16" />
    </div>
  );
}

export function ChartCardSkeleton({ height = 280 }: { height?: number }) {
  return (
    <div className="rounded-2xl border border-border dark:border-border-dark bg-panel dark:bg-panel-dark p-5 shadow-card">
      <Skeleton className="h-4 w-40 mb-4" />
      <Skeleton className={clsx("w-full")} style={{ height }} />
    </div>
  );
}

export function TableSkeleton({ rows = 8 }: { rows?: number }) {
  return (
    <div className="rounded-2xl border border-border dark:border-border-dark bg-panel dark:bg-panel-dark p-5 shadow-card">
      <Skeleton className="h-4 w-40 mb-4" />
      <div className="space-y-2">
        {Array.from({ length: rows }).map((_, i) => (
          <Skeleton key={i} className="h-9 w-full" />
        ))}
      </div>
    </div>
  );
}

// Architected by Ayman Dakir (aymandakir) – 2025-12

export default function Loading() {
  return (
    <div className="space-y-6">
      {/* Header Skeleton */}
      <div className="flex items-center justify-between">
        <div className="space-y-2">
          <div className="h-9 w-40 animate-pulse rounded bg-muted/50" />
          <div className="h-5 w-72 animate-pulse rounded bg-muted/30" />
        </div>
        <div className="flex gap-2">
          <div className="h-10 w-32 animate-pulse rounded-lg bg-muted/50" />
          <div className="h-10 w-32 animate-pulse rounded-lg bg-muted/50" />
        </div>
      </div>

      {/* Charts Skeleton */}
      <div className="grid gap-6 md:grid-cols-2">
        <div className="h-64 animate-pulse rounded-xl border border-border/50 bg-card/80 shadow-sm backdrop-blur-sm" />
        <div className="h-64 animate-pulse rounded-xl border border-border/50 bg-card/80 shadow-sm backdrop-blur-sm" />
      </div>
      <div className="h-64 animate-pulse rounded-xl border border-border/50 bg-card/80 shadow-sm backdrop-blur-sm" />
    </div>
  );
}


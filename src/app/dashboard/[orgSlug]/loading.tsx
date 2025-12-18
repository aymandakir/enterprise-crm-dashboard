// Architected by Ayman Dakir (aymandakir) – 2025-12

export default function Loading() {
  return (
    <div className="space-y-8">
      {/* Hero Header Skeleton */}
      <div className="space-y-4">
        <div className="space-y-2">
          <div className="h-10 w-64 animate-pulse rounded bg-muted/50" />
          <div className="h-6 w-96 animate-pulse rounded bg-muted/30" />
        </div>
        <div className="flex gap-2">
          <div className="h-7 w-32 animate-pulse rounded-full bg-muted/30" />
          <div className="h-7 w-40 animate-pulse rounded-full bg-muted/30" />
        </div>
      </div>

      {/* KPI Cards Skeleton */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {[1, 2, 3, 4].map((i) => (
          <div
            key={i}
            className="rounded-xl border border-border/50 bg-card/80 p-6 shadow-sm backdrop-blur-sm"
          >
            <div className="space-y-3">
              <div className="h-4 w-24 animate-pulse rounded bg-muted/50" />
              <div className="h-8 w-32 animate-pulse rounded bg-muted/50" />
            </div>
          </div>
        ))}
      </div>

      {/* Content Cards Skeleton */}
      <div className="grid gap-6 md:grid-cols-2">
        <div className="rounded-xl border border-border/50 bg-card/80 p-6 shadow-sm backdrop-blur-sm">
          <div className="space-y-4">
            <div className="h-6 w-32 animate-pulse rounded bg-muted/50" />
            <div className="space-y-2">
              {[1, 2, 3].map((i) => (
                <div key={i} className="h-16 animate-pulse rounded-lg bg-muted/30" />
              ))}
            </div>
          </div>
        </div>
        <div className="rounded-xl border border-border/50 bg-card/80 p-6 shadow-sm backdrop-blur-sm">
          <div className="space-y-4">
            <div className="h-6 w-32 animate-pulse rounded bg-muted/50" />
            <div className="space-y-2">
              {[1, 2, 3].map((i) => (
                <div key={i} className="h-16 animate-pulse rounded-lg bg-muted/30" />
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}


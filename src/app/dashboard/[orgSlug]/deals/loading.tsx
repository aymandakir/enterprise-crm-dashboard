// Architected by Ayman Dakir (aymandakir) – 2025-12

export default function Loading() {
  return (
    <div className="space-y-6">
      {/* Header Skeleton */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div className="space-y-2">
            <div className="h-9 w-32 animate-pulse rounded bg-muted/50" />
            <div className="h-5 w-64 animate-pulse rounded bg-muted/30" />
          </div>
          <div className="flex gap-2">
            <div className="h-10 w-24 animate-pulse rounded-lg bg-muted/50" />
            <div className="h-10 w-32 animate-pulse rounded-lg bg-muted/50" />
          </div>
        </div>

        {/* Filters Skeleton */}
        <div className="flex gap-3">
          <div className="h-10 flex-1 min-w-[200px] animate-pulse rounded-lg bg-muted/30" />
          <div className="h-10 w-32 animate-pulse rounded-lg bg-muted/30" />
          <div className="h-10 w-32 animate-pulse rounded-lg bg-muted/30" />
        </div>
      </div>

      {/* Kanban Board Skeleton */}
      <div className="flex gap-4 overflow-x-auto pb-4">
        {[1, 2, 3, 4].map((i) => (
          <div
            key={i}
            className="min-w-[300px] rounded-xl border border-border/50 bg-card/80 p-4 shadow-sm backdrop-blur-sm"
          >
            <div className="space-y-3">
              <div className="h-6 w-24 animate-pulse rounded bg-muted/50" />
              <div className="h-4 w-16 animate-pulse rounded bg-muted/30" />
              <div className="space-y-2 pt-2">
                {[1, 2].map((j) => (
                  <div key={j} className="h-20 animate-pulse rounded-lg bg-muted/30" />
                ))}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}


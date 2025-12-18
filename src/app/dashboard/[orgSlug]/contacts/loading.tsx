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
          <div className="h-10 w-32 animate-pulse rounded-lg bg-muted/50" />
        </div>

        {/* Search Skeleton */}
        <div className="h-10 w-full animate-pulse rounded-lg bg-muted/30" />
      </div>

      {/* Table Skeleton */}
      <div className="rounded-xl border border-border/50 bg-card/80 shadow-sm backdrop-blur-sm">
        <div className="p-6">
          <div className="space-y-3">
            {[1, 2, 3, 4, 5].map((i) => (
              <div key={i} className="h-16 animate-pulse rounded-lg bg-muted/30" />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}


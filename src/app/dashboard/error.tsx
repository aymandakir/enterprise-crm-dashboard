"use client";

import { useEffect } from "react";
import { ErrorBoundary } from "@/components/error-boundary";

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("Dashboard error:", error);
  }, [error]);

  return (
    <ErrorBoundary>
      <div className="flex min-h-[400px] flex-col items-center justify-center p-8">
        <div className="max-w-md space-y-4 text-center">
          <h2 className="text-2xl font-semibold text-card-foreground">
            Something went wrong
          </h2>
          <p className="text-muted-foreground">
            We encountered an error loading the dashboard. Please try again.
          </p>
          <button
            onClick={reset}
            className="rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90"
          >
            Try again
          </button>
        </div>
      </div>
    </ErrorBoundary>
  );
}



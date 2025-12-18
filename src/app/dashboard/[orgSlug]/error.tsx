"use client";

// Architected by Ayman Dakir (aymandakir) – 2025-12

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { ErrorBoundary } from "@/components/error-boundary";

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const router = useRouter();

  useEffect(() => {
    // Log error for debugging
    console.error("Dashboard org-scoped error:", error);
    
    // If it's an auth error, redirect to login
    if (error.message?.includes("Not authenticated") || error.message?.includes("Not a member")) {
      router.push("/login?error=unauthorized");
    }
  }, [error, router]);

  return (
    <ErrorBoundary>
      <div className="flex min-h-[400px] flex-col items-center justify-center p-8">
        <div className="max-w-md space-y-4 text-center">
          <h2 className="text-2xl font-semibold text-card-foreground">
            Something went wrong
          </h2>
          <p className="text-muted-foreground">
            {error.message?.includes("Not authenticated") || error.message?.includes("Not a member")
              ? "You don't have access to this organization. Please sign in or contact your administrator."
              : "We encountered an error loading this page. Please try again."}
          </p>
          <div className="flex gap-2 justify-center">
            <button
              onClick={reset}
              className="rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90 transition-colors"
            >
              Try again
            </button>
            {(error.message?.includes("Not authenticated") || error.message?.includes("Not a member")) && (
              <button
                onClick={() => router.push("/login")}
                className="rounded-md border border-border bg-background px-4 py-2 text-sm font-medium text-foreground hover:bg-accent transition-colors"
              >
                Sign in
              </button>
            )}
          </div>
        </div>
      </div>
    </ErrorBoundary>
  );
}



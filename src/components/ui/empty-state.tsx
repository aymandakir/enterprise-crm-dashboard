// Architected by Ayman Dakir (aymandakir) – 2025-12

import { LucideIcon } from "lucide-react";

interface EmptyStateProps {
  icon: LucideIcon;
  title: string;
  description: string;
  action?: {
    label: string;
    onClick: () => void;
  };
  className?: string;
}

/**
 * Reusable empty state component for consistent UX across the application.
 * Displays an icon, title, description, and optional primary action button.
 *
 * @example
 * ```tsx
 * <EmptyState
 *   icon={Users}
 *   title="No deals yet"
 *   description="Create your first deal to start tracking your pipeline"
 *   action={{
 *     label: "Create Deal",
 *     onClick: () => setShowDialog(true)
 *   }}
 * />
 * ```
 */
export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
  className = "",
}: EmptyStateProps) {
  return (
    <div
      className={`flex flex-col items-center justify-center rounded-xl border border-border/50 bg-card/80 p-12 text-center backdrop-blur-sm ${className}`}
      role="status"
      aria-live="polite"
    >
      <div className="mb-4 rounded-full bg-muted/50 p-4">
        <Icon className="h-8 w-8 text-muted-foreground" aria-hidden="true" />
      </div>
      <h3 className="mb-2 text-lg font-semibold tracking-tight text-card-foreground">
        {title}
      </h3>
      <p className="mb-6 max-w-sm text-sm text-muted-foreground leading-relaxed">
        {description}
      </p>
      {action && (
        <button
          onClick={action.onClick}
          className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground shadow-sm transition-all duration-150 hover:bg-primary/90 hover:shadow-md hover:-translate-y-0.5 focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2"
          aria-label={action.label}
        >
          {action.label}
        </button>
      )}
    </div>
  );
}


"use client";

// Architected by Ayman Dakir (aymandakir) – 2025-12

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { createLeadSchema, type CreateLead } from "@/lib/validation";
import type { PipelineStage } from "@/lib/validation";

interface AddLeadDialogProps {
  stages: PipelineStage[];
  onClose: () => void;
  onSuccess: () => void;
}

export function AddLeadDialog({
  stages,
  onClose,
  onSuccess,
}: AddLeadDialogProps) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors },
    reset,
  } = useForm({
    resolver: zodResolver(createLeadSchema),
    defaultValues: {
      stage_id: stages[0]?.id || "",
      value_eur: 0,
      source: "",
      notes: null,
    },
  });

  const onSubmit = async (data: CreateLead) => {
    setLoading(true);
    setError(null);

    try {
      const response = await fetch("/api/leads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.error || "Failed to create lead");
      }

      reset();
      onSuccess();
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create lead");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="w-full max-w-md rounded-xl border border-border/50 bg-card/95 p-6 shadow-xl backdrop-blur-xl animate-in zoom-in-95 duration-200">
        <h2 className="mb-4 text-lg font-semibold tracking-tight text-card-foreground">
          Add New Lead
        </h2>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          {error && (
            <div className="rounded-md bg-destructive/10 p-3 text-sm text-destructive">
              {error}
            </div>
          )}

          <div>
            <label
              htmlFor="name"
              className="block text-sm font-medium text-card-foreground"
            >
              Name *
            </label>
            <input
              id="name"
              {...register("name")}
              className="mt-1 block w-full rounded-lg border border-border/50 bg-background/50 px-3 py-2 text-sm backdrop-blur-sm transition-all duration-150 focus:border-accent/50 focus:outline-none focus:ring-2 focus:ring-accent/20"
            />
            {errors.name && (
              <p className="mt-1 text-xs text-destructive">
                {errors.name.message}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="email"
              className="block text-sm font-medium text-card-foreground"
            >
              Email *
            </label>
            <input
              id="email"
              type="email"
              {...register("email")}
              className="mt-1 block w-full rounded-lg border border-border/50 bg-background/50 px-3 py-2 text-sm backdrop-blur-sm transition-all duration-150 focus:border-accent/50 focus:outline-none focus:ring-2 focus:ring-accent/20"
            />
            {errors.email && (
              <p className="mt-1 text-xs text-destructive">
                {errors.email.message}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="company_name"
              className="block text-sm font-medium text-card-foreground"
            >
              Company Name *
            </label>
            <input
              id="company_name"
              {...register("company_name")}
              className="mt-1 block w-full rounded-lg border border-border/50 bg-background/50 px-3 py-2 text-sm backdrop-blur-sm transition-all duration-150 focus:border-accent/50 focus:outline-none focus:ring-2 focus:ring-accent/20"
            />
            {errors.company_name && (
              <p className="mt-1 text-xs text-destructive">
                {errors.company_name.message}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="value_eur"
              className="block text-sm font-medium text-card-foreground"
            >
              Value (€)
            </label>
            <input
              id="value_eur"
              type="number"
              step="0.01"
              {...register("value_eur", { valueAsNumber: true })}
              className="mt-1 block w-full rounded-lg border border-border/50 bg-background/50 px-3 py-2 text-sm backdrop-blur-sm transition-all duration-150 focus:border-accent/50 focus:outline-none focus:ring-2 focus:ring-accent/20"
            />
            {errors.value_eur && (
              <p className="mt-1 text-xs text-destructive">
                {errors.value_eur.message}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="source"
              className="block text-sm font-medium text-card-foreground"
            >
              Source
            </label>
            <input
              id="source"
              {...register("source")}
              className="mt-1 block w-full rounded-lg border border-border/50 bg-background/50 px-3 py-2 text-sm backdrop-blur-sm transition-all duration-150 focus:border-accent/50 focus:outline-none focus:ring-2 focus:ring-accent/20"
            />
            {errors.source && (
              <p className="mt-1 text-xs text-destructive">
                {errors.source.message}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="stage_id"
              className="block text-sm font-medium text-card-foreground"
            >
              Stage *
            </label>
            <select
              id="stage_id"
              {...register("stage_id")}
              className="mt-1 block w-full rounded-lg border border-border/50 bg-background/50 px-3 py-2 text-sm backdrop-blur-sm transition-all duration-150 focus:border-accent/50 focus:outline-none focus:ring-2 focus:ring-accent/20"
            >
              {stages.map((stage) => (
                <option key={stage.id} value={stage.id}>
                  {stage.name}
                </option>
              ))}
            </select>
            {errors.stage_id && (
              <p className="mt-1 text-xs text-destructive">
                {errors.stage_id.message}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="notes"
              className="block text-sm font-medium text-card-foreground"
            >
              Notes
            </label>
            <textarea
              id="notes"
              {...register("notes")}
              rows={3}
              className="mt-1 block w-full rounded-lg border border-border/50 bg-background/50 px-3 py-2 text-sm backdrop-blur-sm transition-all duration-150 focus:border-accent/50 focus:outline-none focus:ring-2 focus:ring-accent/20"
            />
            {errors.notes && (
              <p className="mt-1 text-xs text-destructive">
                {errors.notes.message}
              </p>
            )}
          </div>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-border/50 bg-card/80 px-4 py-2 text-sm font-medium backdrop-blur-sm transition-all duration-150 hover:border-accent/30 hover:bg-accent-soft/30"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground shadow-sm transition-all duration-150 disabled:opacity-50 hover:bg-primary/90 hover:shadow-md hover:-translate-y-0.5"
            >
              {loading ? "Creating..." : "Create Lead"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}


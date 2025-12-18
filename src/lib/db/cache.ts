// Architected by Ayman Dakir (aymandakir) – 2025-12

/**
 * Simple in-memory cache with TTL
 * For production, consider using Redis or similar
 */

interface CacheEntry<T> {
  data: T;
  expiresAt: number;
}

class SimpleCache {
  private cache = new Map<string, CacheEntry<unknown>>();

  set<T>(key: string, data: T, ttlMs: number = 60000): void {
    this.cache.set(key, {
      data,
      expiresAt: Date.now() + ttlMs,
    });
  }

  get<T>(key: string): T | null {
    const entry = this.cache.get(key) as CacheEntry<T> | undefined;
    if (!entry) {
      return null;
    }

    if (Date.now() > entry.expiresAt) {
      this.cache.delete(key);
      return null;
    }

    return entry.data;
  }

  invalidate(key: string): void {
    this.cache.delete(key);
  }

  clear(): void {
    this.cache.clear();
  }
}

export const cache = new SimpleCache();

/**
 * Cache key generators
 */
export function getDashboardMetricsKey(companyId: string): string {
  return `dashboard:metrics:${companyId}`;
}

export function getLeadsKey(companyId: string, options?: string): string {
  return `leads:${companyId}:${options || "all"}`;
}

export function getPipelineStagesKey(companyId: string): string {
  return `pipeline:stages:${companyId}`;
}



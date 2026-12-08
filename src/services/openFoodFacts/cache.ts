/**
 * NutriScan — Product Cache
 *
 * LRU-style in-memory cache for recently looked-up products.
 * Prevents unnecessary repeat API calls when the same barcode
 * is scanned multiple times in a session.
 *
 * Only successful lookups (found products) are cached.
 * Entries expire after CACHE_TTL_MS to ensure freshness.
 */
import type { Product } from './types';

/** Maximum number of cached entries */
const MAX_CACHE_SIZE = 50;

/** Cache entry time-to-live in milliseconds (15 minutes) */
const CACHE_TTL_MS = 15 * 60 * 1000;

interface CacheEntry {
  product: Product;
  timestamp: number;
}

/**
 * Simple LRU cache backed by a Map (Map preserves insertion order).
 * When a key is accessed, it's removed and re-inserted to move it
 * to the "most recently used" position.
 */
const cache = new Map<string, CacheEntry>();

/**
 * Retrieve a cached product by barcode.
 * Returns null if not cached or expired.
 */
export function getCached(barcode: string): Product | null {
  const entry = cache.get(barcode);

  if (!entry) return null;

  // Check expiry
  if (Date.now() - entry.timestamp > CACHE_TTL_MS) {
    cache.delete(barcode);
    return null;
  }

  // Move to most-recently-used position
  cache.delete(barcode);
  cache.set(barcode, entry);

  return entry.product;
}

/**
 * Cache a successfully looked-up product.
 * Evicts the least-recently-used entry if cache is full.
 */
export function setCached(barcode: string, product: Product): void {
  // If already exists, delete first to refresh position
  if (cache.has(barcode)) {
    cache.delete(barcode);
  }

  // Evict oldest entry if at capacity
  if (cache.size >= MAX_CACHE_SIZE) {
    const oldestKey = cache.keys().next().value;
    if (oldestKey !== undefined) {
      cache.delete(oldestKey);
    }
  }

  cache.set(barcode, {
    product,
    timestamp: Date.now(),
  });
}

/** Clear all cached entries */
export function clearCache(): void {
  cache.clear();
}

/**
 * Get current cache size (for testing/debugging).
 * @internal
 */
export function getCacheSize(): number {
  return cache.size;
}

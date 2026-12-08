/**
 * NutriScan — Device-local history of product comparisons (2–3 products).
 *
 * Single scans are stored by `recentSearches.ts`. Comparisons live in their own
 * file so the existing single-scan history format is untouched.
 *
 * Product snapshots are stored (not just barcodes) so a comparison can be
 * re-opened offline. Scores are re-computed by the rule engine when a
 * comparison is restored; the stored score summary is only used for the list.
 */
import { Platform } from 'react-native';
import * as FileSystem from 'expo-file-system/legacy';

import type { HealthProfile } from '../../engine/types';
import type { Product } from '../../services/openFoodFacts';
import { logger } from '../../lib/logger';

const STORE_FILE_NAME = 'nutriscan-recent-comparisons.json';
export const RECENT_COMPARISON_LIMIT = 10;

export interface RecentComparisonItem {
  readonly product: Product;
  readonly score: number | null;
  readonly bandLabel: string | null;
  readonly bandColorHex: string | null;
}

export interface RecentComparison {
  /** Order-independent identity: sorted barcodes joined with "+". */
  readonly id: string;
  readonly items: readonly RecentComparisonItem[];
  readonly profile: HealthProfile;
  readonly lastComparedAt: string;
}

let memoryFallback: readonly RecentComparison[] = [];
let writeQueue: Promise<void> = Promise.resolve();

// ── Pure helpers (unit-tested) ───────────────────────────────────

/** Same set of products => same id, regardless of slot order. */
export function buildComparisonId(barcodes: readonly string[]): string {
  return [...barcodes].sort().join('+');
}

export function isValidComparison(value: unknown): value is RecentComparison {
  if (!value || typeof value !== 'object') return false;
  const c = value as Partial<RecentComparison>;
  return (
    typeof c.id === 'string' &&
    typeof c.lastComparedAt === 'string' &&
    typeof c.profile === 'string' &&
    Array.isArray(c.items) &&
    c.items.length >= 2 &&
    c.items.length <= 3 &&
    c.items.every(
      (item) =>
        Boolean(item) &&
        typeof item.product === 'object' &&
        item.product !== null &&
        typeof item.product.barcode === 'string',
    )
  );
}

export function sortAndLimitComparisons(
  entries: readonly RecentComparison[],
): readonly RecentComparison[] {
  return [...entries]
    .sort((a, b) => Date.parse(b.lastComparedAt) - Date.parse(a.lastComparedAt))
    .slice(0, RECENT_COMPARISON_LIMIT);
}

/** Upsert by id: a repeated comparison moves to the top instead of duplicating. */
export function upsertComparison(
  existing: readonly RecentComparison[],
  entry: RecentComparison,
): readonly RecentComparison[] {
  return sortAndLimitComparisons([entry, ...existing.filter((e) => e.id !== entry.id)]);
}

// ── Storage ──────────────────────────────────────────────────────

function getStoreUri(): string | null {
  return FileSystem.documentDirectory
    ? `${FileSystem.documentDirectory}${STORE_FILE_NAME}`
    : null;
}

async function readStoredValue(): Promise<string | null> {
  if (Platform.OS === 'web' && typeof localStorage !== 'undefined') {
    return localStorage.getItem(STORE_FILE_NAME);
  }
  const uri = getStoreUri();
  if (!uri) return null;
  const info = await FileSystem.getInfoAsync(uri);
  return info.exists ? FileSystem.readAsStringAsync(uri) : null;
}

async function writeStoredValue(value: string): Promise<void> {
  if (Platform.OS === 'web' && typeof localStorage !== 'undefined') {
    localStorage.setItem(STORE_FILE_NAME, value);
    return;
  }
  const uri = getStoreUri();
  if (uri) await FileSystem.writeAsStringAsync(uri, value);
}

function parseStored(value: string): readonly RecentComparison[] {
  try {
    const parsed: unknown = JSON.parse(value);
    return Array.isArray(parsed) ? parsed.filter(isValidComparison) : [];
  } catch {
    return [];
  }
}

export async function loadRecentComparisons(): Promise<readonly RecentComparison[]> {
  try {
    const stored = await readStoredValue();
    const entries = stored ? sortAndLimitComparisons(parseStored(stored)) : memoryFallback;
    memoryFallback = entries;
    return entries;
  } catch (error: unknown) {
    logger.warn('Unable to load recent comparisons', {
      error: error instanceof Error ? error.message : 'Unknown error',
    });
    return memoryFallback;
  }
}

export async function saveRecentComparison(
  items: readonly RecentComparisonItem[],
  profile: HealthProfile,
): Promise<readonly RecentComparison[]> {
  if (items.length < 2 || items.length > 3) return loadRecentComparisons();

  const entry: RecentComparison = {
    id: buildComparisonId(items.map((item) => item.product.barcode)),
    items,
    profile,
    lastComparedAt: new Date().toISOString(),
  };
  const updated = upsertComparison(await loadRecentComparisons(), entry);

  memoryFallback = updated;
  writeQueue = writeQueue
    .catch(() => undefined)
    .then(async () => writeStoredValue(JSON.stringify(updated)));

  try {
    await writeQueue;
  } catch (error: unknown) {
    logger.warn('Unable to save recent comparison', {
      error: error instanceof Error ? error.message : 'Unknown error',
    });
  }
  return updated;
}

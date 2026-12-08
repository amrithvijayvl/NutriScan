/** Device-local history of successfully evaluated products. */
import { Platform } from 'react-native';
import * as FileSystem from 'expo-file-system/legacy';

import type { EvaluationResult } from '../../engine/types';
import type { Product } from '../../services/openFoodFacts';
import { logger } from '../../lib/logger';

const STORE_FILE_NAME = 'nutriscan-recent-searches.json';
export const RECENT_SEARCH_LIMIT = 10;

export interface RecentSearch {
  readonly barcode: string;
  readonly product: Product;
  readonly evaluation: EvaluationResult;
  readonly lastScannedAt: string;
}

let memoryFallback: readonly RecentSearch[] = [];
let writeQueue: Promise<void> = Promise.resolve();

function getStoreUri(): string | null {
  return FileSystem.documentDirectory
    ? `${FileSystem.documentDirectory}${STORE_FILE_NAME}`
    : null;
}

function parseRecentSearches(value: string): readonly RecentSearch[] {
  try {
    const parsed: unknown = JSON.parse(value);
    if (!Array.isArray(parsed)) return [];

    return parsed.filter((item): item is RecentSearch => {
      if (!item || typeof item !== 'object') return false;
      const candidate = item as Partial<RecentSearch>;
      return (
        typeof candidate.barcode === 'string' &&
        typeof candidate.lastScannedAt === 'string' &&
        Boolean(candidate.product && candidate.product.barcode === candidate.barcode) &&
        Boolean(candidate.evaluation && candidate.evaluation.barcode === candidate.barcode)
      );
    });
  } catch {
    return [];
  }
}

function sortAndLimit(entries: readonly RecentSearch[]): readonly RecentSearch[] {
  return [...entries]
    .sort((left, right) => Date.parse(right.lastScannedAt) - Date.parse(left.lastScannedAt))
    .slice(0, RECENT_SEARCH_LIMIT);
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

export async function loadRecentSearches(): Promise<readonly RecentSearch[]> {
  try {
    const stored = await readStoredValue();
    const recentSearches = stored ? sortAndLimit(parseRecentSearches(stored)) : memoryFallback;
    memoryFallback = recentSearches;
    return recentSearches;
  } catch (error: unknown) {
    logger.warn('Unable to load recent searches', {
      error: error instanceof Error ? error.message : 'Unknown error',
    });
    return memoryFallback;
  }
}

export async function getRecentSearch(barcode: string): Promise<RecentSearch | null> {
  const entries = await loadRecentSearches();
  return entries.find((entry) => entry.barcode === barcode) ?? null;
}

/** Upsert by barcode, keep the most recent scan first, and retain ten entries. */
export async function saveRecentSearch(
  product: Product,
  evaluation: EvaluationResult,
): Promise<readonly RecentSearch[]> {
  const nextEntry: RecentSearch = {
    barcode: product.barcode,
    product,
    evaluation,
    lastScannedAt: new Date().toISOString(),
  };
  const existing = await loadRecentSearches();
  const updated = sortAndLimit([
    nextEntry,
    ...existing.filter((entry) => entry.barcode !== product.barcode),
  ]);

  memoryFallback = updated;
  writeQueue = writeQueue
    .catch(() => undefined)
    .then(async () => writeStoredValue(JSON.stringify(updated)));

  try {
    await writeQueue;
  } catch (error: unknown) {
    logger.warn('Unable to save recent search', {
      error: error instanceof Error ? error.message : 'Unknown error',
    });
  }
  return updated;
}

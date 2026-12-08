/**
 * NutriScan — Product Cache Tests
 */
import { getCached, setCached, clearCache, getCacheSize } from '../../../src/services/openFoodFacts/cache';
import type { Product } from '../../../src/services/openFoodFacts/types';

// Helper to create a minimal product
function makeProduct(barcode: string): Product {
  return {
    barcode,
    name: `Product ${barcode}`,
    allergens: [],
  };
}

describe('Product Cache', () => {
  beforeEach(() => {
    clearCache();
  });

  it('returns null for unknown barcode', () => {
    expect(getCached('1234567890123')).toBeNull();
  });

  it('stores and retrieves a product', () => {
    const product = makeProduct('1234567890123');
    setCached('1234567890123', product);

    const cached = getCached('1234567890123');
    expect(cached).toEqual(product);
  });

  it('returns null for expired entries', () => {
    const product = makeProduct('1234567890123');
    setCached('1234567890123', product);

    // Advance time past TTL (15 minutes)
    const originalNow = Date.now;
    Date.now = () => originalNow() + 16 * 60 * 1000;

    expect(getCached('1234567890123')).toBeNull();

    Date.now = originalNow;
  });

  it('does not return expired entry and removes it', () => {
    const product = makeProduct('1234567890123');
    setCached('1234567890123', product);

    const originalNow = Date.now;
    const baseTime = originalNow();
    Date.now = () => baseTime + 16 * 60 * 1000;

    getCached('1234567890123'); // Should remove expired entry
    expect(getCacheSize()).toBe(0);

    Date.now = originalNow;
  });

  it('evicts oldest entry when cache is full', () => {
    // Fill cache to max (50 entries)
    for (let i = 0; i < 50; i++) {
      const barcode = String(i).padStart(13, '0');
      setCached(barcode, makeProduct(barcode));
    }

    expect(getCacheSize()).toBe(50);

    // Add one more — should evict the first one
    setCached('9999999999999', makeProduct('9999999999999'));
    expect(getCacheSize()).toBe(50);

    // First entry should be evicted
    expect(getCached('0000000000000')).toBeNull();
    // New entry should exist
    expect(getCached('9999999999999')).not.toBeNull();
  });

  it('refreshes position on access (LRU behavior)', () => {
    // Add 3 entries
    setCached('0000000000001', makeProduct('0000000000001'));
    setCached('0000000000002', makeProduct('0000000000002'));
    setCached('0000000000003', makeProduct('0000000000003'));

    // Access the first one (should move it to most recently used)
    getCached('0000000000001');

    // Fill cache up to capacity (48 new entries + 2 existing = 50 total; entry 2 evicted)
    for (let i = 4; i < 52; i++) {
      const barcode = String(i).padStart(13, '0');
      setCached(barcode, makeProduct(barcode));
    }

    // Entry 1 should survive (was refreshed), entry 2 should be evicted
    expect(getCached('0000000000001')).not.toBeNull();
    expect(getCached('0000000000002')).toBeNull();
  });

  it('clears all entries', () => {
    setCached('1234567890123', makeProduct('1234567890123'));
    setCached('9876543210987', makeProduct('9876543210987'));

    expect(getCacheSize()).toBe(2);

    clearCache();

    expect(getCacheSize()).toBe(0);
    expect(getCached('1234567890123')).toBeNull();
  });

  it('updates existing entry on re-set', () => {
    const product1 = makeProduct('1234567890123');
    setCached('1234567890123', product1);

    const product2 = { ...product1, name: 'Updated Name' };
    setCached('1234567890123', product2);

    const cached = getCached('1234567890123');
    expect(cached?.name).toBe('Updated Name');
    expect(getCacheSize()).toBe(1);
  });
});

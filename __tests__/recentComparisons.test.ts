import {
  RECENT_COMPARISON_LIMIT,
  buildComparisonId,
  isValidComparison,
  upsertComparison,
  type RecentComparison,
} from '../src/features/recentSearches/recentComparisons';
import type { Product } from '../src/services/openFoodFacts';

function makeEntry(barcodes: string[], at: string): RecentComparison {
  return {
    id: buildComparisonId(barcodes),
    profile: 'general',
    lastComparedAt: at,
    items: barcodes.map((barcode) => ({
      product: { barcode, name: `P${barcode}` } as unknown as Product,
      score: 50,
      bandLabel: 'Moderate',
      bandColorHex: '#F59E0B',
    })),
  };
}

describe('recent comparisons history', () => {
  it('builds the same id regardless of slot order', () => {
    expect(buildComparisonId(['3', '1', '2'])).toBe('1+2+3');
    expect(buildComparisonId(['2', '3', '1'])).toBe(buildComparisonId(['1', '2', '3']));
  });

  it('does not duplicate a repeated comparison and moves it to the top', () => {
    const first = makeEntry(['111111', '222222'], '2026-01-01T10:00:00Z');
    const other = makeEntry(['333333', '444444'], '2026-01-01T11:00:00Z');
    const again = makeEntry(['222222', '111111'], '2026-01-01T12:00:00Z');

    const list = upsertComparison(upsertComparison([], first), other);
    const updated = upsertComparison(list, again);

    expect(updated).toHaveLength(2);
    expect(updated[0]!.id).toBe(first.id);
    expect(updated[0]!.lastComparedAt).toBe('2026-01-01T12:00:00Z');
  });

  it('keeps at most RECENT_COMPARISON_LIMIT entries, newest first', () => {
    let list: readonly RecentComparison[] = [];
    for (let i = 0; i < RECENT_COMPARISON_LIMIT + 4; i++) {
      const minute = String(i).padStart(2, '0');
      list = upsertComparison(
        list,
        makeEntry([`10000${i}`, `20000${i}`], `2026-01-01T10:${minute}:00Z`),
      );
    }
    expect(list).toHaveLength(RECENT_COMPARISON_LIMIT);
    expect(list[0]!.lastComparedAt).toBe(`2026-01-01T10:${String(RECENT_COMPARISON_LIMIT + 3).padStart(2, '0')}:00Z`);
  });

  it('validates stored entries (2–3 products with barcodes)', () => {
    expect(isValidComparison(makeEntry(['111111', '222222'], '2026-01-01T10:00:00Z'))).toBe(true);
    expect(isValidComparison(makeEntry(['111111'], '2026-01-01T10:00:00Z'))).toBe(false);
    expect(isValidComparison({ id: 'x' })).toBe(false);
    expect(isValidComparison(null)).toBe(false);
  });
});

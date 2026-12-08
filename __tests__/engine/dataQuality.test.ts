/**
 * NutriScan — Data Quality Tests
 *
 * Verifies:
 * - Completeness checking (HIGH, MEDIUM, LOW)
 * - Negative nutrient rejection
 * - Impossible relationships (saturated fat > fat, sugars > carbs)
 * - Missing ingredient list flag
 * - INVALID confidence on corrupted data
 */

import { validateDataQuality } from '../../src/engine/dataQuality';
import type { EngineProductInput } from '../../src/engine/types';

function createMockInput(overrides: Partial<EngineProductInput> = {}): EngineProductInput {
  return {
    barcode: '1234567890123',
    name: 'Sample Food',
    nutrition: {
      energyKcal: 200,
      fat: 10,
      saturatedFat: 3,
      carbohydrates: 25,
      sugars: 5,
      protein: 8,
      salt: 0.5,
      sodium: 200,
      fiber: 4,
    },
    ingredients: [
      { raw: 'Oats', normalized: 'oats', position: 0 },
      { raw: 'Water', normalized: 'water', position: 1 },
    ],
    allergens: [],
    dataSource: 'Open Food Facts',
    evaluatedAt: '2026-10-13T12:00:00Z',
    ...overrides,
  };
}

describe('Data Quality Validator', () => {
  it('assigns HIGH confidence when all core nutrients and ingredients are present', () => {
    const input = createMockInput();
    const result = validateDataQuality(input);
    expect(result.confidence).toBe('HIGH');
    expect(result.issues).toHaveLength(0);
    expect(result.ingredientsAvailable).toBe(true);
    expect(result.coreNutrientCompleteness).toBe(1);
  });

  it('assigns MEDIUM confidence when ingredients are missing', () => {
    const input = createMockInput({ ingredients: [] });
    const result = validateDataQuality(input);
    expect(result.confidence).toBe('MEDIUM');
    expect(result.ingredientsAvailable).toBe(false);
    expect(result.issues.some((i) => i.flag === 'DQ_NO_INGREDIENTS')).toBe(true);
  });

  it('assigns LOW confidence when saturated fat > total fat', () => {
    const input = createMockInput({
      nutrition: {
        fat: 5,
        saturatedFat: 10, // impossible
      },
    });
    const result = validateDataQuality(input);
    expect(result.confidence).toBe('LOW');
    expect(result.issues.some((i) => i.flag === 'DQ_IMPOSSIBLE_RELATION')).toBe(true);
  });

  it('assigns INVALID confidence when both impossible relations and negative values occur', () => {
    const input = createMockInput({
      nutrition: {
        fat: 2,
        saturatedFat: 15,
        sugars: -5,
      },
    });
    const result = validateDataQuality(input);
    expect(result.confidence).toBe('INVALID');
    expect(result.issues.some((i) => i.flag === 'DQ_NUMERIC_AMBIGUITY')).toBe(true);
  });

  it('flags stale source data over 30 days', () => {
    const input = createMockInput({
      dataAgeSeconds: 40 * 24 * 3600, // 40 days
    });
    const result = validateDataQuality(input);
    expect(result.issues.some((i) => i.flag === 'DQ_SOURCE_STALE')).toBe(true);
  });
});

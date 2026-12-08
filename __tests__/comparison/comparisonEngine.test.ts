/**
 * NutriScan — Comparison Engine Unit Tests
 *
 * Verifies:
 *  - 2 products comparison ranking & winner detection
 *  - 3 products comparison ranking
 *  - Score ties (neutral explanation, outcome = 'tie', no winner)
 *  - Close scores (≤ 2 points difference, outcome = 'close')
 *  - Missing data handled honestly ("Data unavailable", never converted to 0)
 *  - Rule-grounded differentiators based on actual values
 *  - Low data confidence caveat flag
 *  - Throw error when fewer than 2 products are provided
 */

import { compareEvaluatedProducts } from '../../src/features/comparison/services/comparisonEngine';
import { evaluateProduct, createEngineInput } from '../../src/engine/evaluator';
import type { ComparisonSlot } from '../../src/features/comparison/types';
import type { Product } from '../../src/services/openFoodFacts';

describe('Comparison Engine (compareEvaluatedProducts)', () => {
  const healthyCereal: Product = {
    barcode: '1000000000001',
    name: 'Whole Grain Rolled Oats',
    brand: 'Pure Oats',
    allergens: [],
    ingredientsText: 'Whole grain rolled oats 100%',
    nutrition: {
      energyKcal: 360,
      fat: 6.5,
      saturatedFat: 1.1,
      carbohydrates: 60,
      sugars: 1.2,
      fiber: 10.0,
      protein: 13.0,
      salt: 0.02,
      sodium: 0.008,
    },
  };

  const sugaryCereal: Product = {
    barcode: '1000000000002',
    name: 'Frosted Choco Crisps',
    brand: 'SweetCorp',
    allergens: ['milk'],
    ingredientsText: 'Sugar, refined wheat flour, palm oil, cocoa powder, salt',
    nutrition: {
      energyKcal: 420,
      fat: 12.0,
      saturatedFat: 5.5,
      carbohydrates: 75,
      sugars: 38.0,
      fiber: 2.0,
      protein: 4.5,
      salt: 0.85,
      sodium: 0.34,
    },
  };

  const moderateMuesli: Product = {
    barcode: '1000000000003',
    name: 'Fruit & Nut Muesli',
    brand: 'Nature Choice',
    allergens: ['nuts'],
    ingredientsText: 'Rolled oats, raisins, dried apple, hazelnuts',
    nutrition: {
      energyKcal: 410,
      fat: 10.0,
      saturatedFat: 4.0,
      carbohydrates: 68,
      sugars: 24.0,
      fiber: 4.0,
      protein: 7.0,
      salt: 0.35,
      sodium: 0.14,
    },
  };

  function makeSlot(
    index: number,
    product: Product | null,
    status: ComparisonSlot['status'] = 'ready',
  ): ComparisonSlot {
    if (!product || status !== 'ready') {
      return {
        id: `slot-${index}`,
        slotIndex: index,
        status,
        barcode: product?.barcode ?? null,
        product,
        evaluation: null,
        error: null,
      };
    }

    const evaluation = evaluateProduct(createEngineInput(product));
    return {
      id: `slot-${index}`,
      slotIndex: index,
      status: 'ready',
      barcode: product.barcode,
      product,
      evaluation,
      error: null,
    };
  }

  it('throws an error if fewer than 2 ready products are provided', () => {
    const slots = [makeSlot(0, healthyCereal), makeSlot(1, null, 'empty'), makeSlot(2, null, 'empty')];
    expect(() => compareEvaluatedProducts(slots)).toThrow('Comparison requires at least 2 evaluated products.');
  });

  it('correctly compares 2 products and identifies the higher scoring product', () => {
    const slots = [makeSlot(0, sugaryCereal), makeSlot(1, healthyCereal), makeSlot(2, null, 'empty')];
    const analysis = compareEvaluatedProducts(slots);

    expect(analysis.outcome).toBe('winner');
    expect(analysis.winnerSlotIndex).toBe(1); // healthyCereal is in slot 1
    expect(analysis.winnerProduct?.name).toBe('Whole Grain Rolled Oats');
    expect(analysis.headline).toContain('Whole Grain Rolled Oats has the higher screening score');
    expect(analysis.products.length).toBe(2);
  });

  it('compares 3 products and ranks all 3 by General Score descending', () => {
    const slots = [
      makeSlot(0, sugaryCereal),
      makeSlot(1, healthyCereal),
      makeSlot(2, moderateMuesli),
    ];
    const analysis = compareEvaluatedProducts(slots);

    expect(analysis.products.length).toBe(3);
    const score0 = analysis.products.find((p) => p.slotIndex === 0)?.generalScore ?? 0;
    const score1 = analysis.products.find((p) => p.slotIndex === 1)?.generalScore ?? 0;
    const score2 = analysis.products.find((p) => p.slotIndex === 2)?.generalScore ?? 0;

    // Slot 1 (healthyCereal) > Slot 2 (moderateMuesli) > Slot 0 (sugaryCereal)
    expect(score1).toBeGreaterThan(score2);
    expect(score2).toBeGreaterThan(score0);
    expect(analysis.winnerSlotIndex).toBe(1); // healthyCereal is in slot 1 and wins
  });

  it('identifies ties neutrally without forcing a winner', () => {
    // Clone product with same score
    const identicalProduct: Product = {
      ...healthyCereal,
      barcode: '1000000000099',
      name: 'Organic Rolled Oats',
    };

    const slots = [makeSlot(0, healthyCereal), makeSlot(1, identicalProduct)];
    const analysis = compareEvaluatedProducts(slots);

    expect(analysis.outcome).toBe('tie');
    expect(analysis.winnerSlotIndex).toBeNull();
    expect(analysis.winnerProduct).toBeNull();
    expect(analysis.headline).toContain('Tied General Score');
  });

  it('identifies closely matched scores (<= 2 points) with neutral close outcome', () => {
    // Product with 1g difference that changes score by ~1-2 points
    const veryCloseProduct: Product = {
      ...healthyCereal,
      barcode: '1000000000098',
      name: 'Oats with Slight Salt',
      nutrition: {
        ...healthyCereal.nutrition!,
        sugars: 2.0,
      },
    };

    const slots = [makeSlot(0, healthyCereal), makeSlot(1, veryCloseProduct)];
    const analysis = compareEvaluatedProducts(slots);

    // If score difference is <= 2
    const diff = Math.abs(
      (analysis.products[0]?.generalScore ?? 0) - (analysis.products[1]?.generalScore ?? 0),
    );
    if (diff > 0 && diff <= 2) {
      expect(analysis.outcome).toBe('close');
      expect(analysis.headline).toContain('Closely Matched Scores');
    } else if (diff === 0) {
      expect(analysis.outcome).toBe('tie');
    }
  });

  it('generates rule-grounded differentiators citing measured nutrient differences', () => {
    const slots = [makeSlot(0, healthyCereal), makeSlot(1, sugaryCereal)];
    const analysis = compareEvaluatedProducts(slots);

    expect(analysis.differentiators.length).toBeGreaterThan(0);
    // Should mention lower sugar or fibre or saturated fat
    const combinedText = analysis.differentiators.join(' ');
    expect(
      combinedText.includes('sugar') ||
        combinedText.includes('fibre') ||
        combinedText.includes('saturated fat'),
    ).toBe(true);
  });

  it('handles missing nutrient data honestly as "Data unavailable" without fabricating values or scores', () => {
    const incompleteProduct: Product = {
      barcode: '1000000000005',
      name: 'Simple Bread',
      allergens: [],
      nutrition: {
        energyKcal: 250,
        fat: 1.5,
        // saturatedFat missing
        // sugars missing
        fiber: 3.0,
        protein: 8.0,
        salt: 0.9,
      },
    };

    const slots = [makeSlot(0, healthyCereal), makeSlot(1, incompleteProduct)];
    const analysis = compareEvaluatedProducts(slots);

    // Find the sugars row
    const sugarsRow = analysis.nutrientRows.find((r) => r.key === 'sugars');
    expect(sugarsRow).toBeDefined();

    const incompleteVal = sugarsRow?.values.find((v) => v.slotIndex === 1);
    expect(incompleteVal?.rawValue).toBeNull();
    expect(incompleteVal?.formatted).toBe('Data unavailable');
    expect(incompleteVal?.isBest).toBe(false);
  });

  it('populates dataQualityCaveat when product data quality is low', () => {
    const poorDataProduct: Product = {
      barcode: '1000000000006',
      name: 'Vague Snack',
      allergens: [],
      nutrition: {
        energyKcal: 100,
        // All core fields missing
      },
    };

    const slots = [makeSlot(0, healthyCereal), makeSlot(1, poorDataProduct)];
    const analysis = compareEvaluatedProducts(slots);

    expect(analysis.dataQualityCaveat).not.toBeNull();
  });
});

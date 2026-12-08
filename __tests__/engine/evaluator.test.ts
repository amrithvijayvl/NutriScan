/**
 * NutriScan — Evaluation Orchestrator Tests
 *
 * Verifies:
 * - Determinism: identical input evaluates to identical output
 * - End-to-end execution from raw OFf-like Product model
 * - Top negative and positive reasons generated
 * - Profile switching changes profileFindings without modifying general score
 * - Guarded execution when ingredients are missing
 */

import { evaluateProduct, createEngineInput } from '../../src/engine/evaluator';

describe('Evaluation Orchestrator (evaluator)', () => {
  const sampleOffProduct = {
    barcode: '3017620422003',
    name: 'Nutella Hazelnut Spread',
    brand: 'Ferrero',
    nutrition: {
      energyKcal: 539,
      fat: 30.9,
      saturatedFat: 10.6,
      carbohydrates: 57.5,
      sugars: 56.3,
      fiber: 0,
      protein: 6.3,
      salt: 0.107,
    },
    ingredientsText: 'Sugar, Palm oil, Hazelnuts 13%, Skimmed milk powder 8.7%, Fat-reduced cocoa 7.4%, Emulsifier: lecithins (soya), Vanillin',
    allergens: ['nuts', 'milk', 'soybeans'],
  };

  it('evaluates deterministically: running twice returns identical score and contributions', () => {
    const input1 = { ...createEngineInput(sampleOffProduct), evaluatedAt: '2026-10-13T12:00:00Z' };
    const input2 = { ...createEngineInput(sampleOffProduct), evaluatedAt: '2026-10-13T12:00:00Z' };

    const result1 = evaluateProduct(input1);
    const result2 = evaluateProduct(input2);

    expect(result1.generalScore).toBe(result2.generalScore);
    expect(result1.generalScore).toBeGreaterThanOrEqual(0);
    expect(result1.generalScore).toBeLessThanOrEqual(100);
    expect(result1.scoreBand).toBe(result2.scoreBand);
    expect(result1.contributions.length).toBe(result2.contributions.length);
    expect(result1.rawNegativeSum).toBe(result2.rawNegativeSum);
  });

  it('populates top negative and positive reasons for explainability', () => {
    const input = createEngineInput(sampleOffProduct);
    const result = evaluateProduct(input);

    expect(result.topNegativeReasons.length).toBeGreaterThan(0);
    expect(result.topNegativeReasons[0]?.scoreImpact).toBeLessThan(0);
  });

  it('guarantees generalScore is unchanged when active profile changes', () => {
    const input = createEngineInput(sampleOffProduct);

    const generalResult = evaluateProduct(input, 'general');
    const diabetesResult = evaluateProduct(input, 'diabetes');
    const bpResult = evaluateProduct(input, 'highBloodPressure');

    expect(diabetesResult.generalScore).toBe(generalResult.generalScore);
    expect(bpResult.generalScore).toBe(generalResult.generalScore);

    // Profile findings reflect condition
    expect(diabetesResult.profileFindings.length).toBeGreaterThan(0);
    expect(diabetesResult.activeProfile).toBe('diabetes');
    expect(bpResult.activeProfile).toBe('highBloodPressure');
  });

  it('gracefully handles missing ingredients by suppressing ingredient rules without crashing', () => {
    const productWithoutIngredients = {
      barcode: '1111111111111',
      name: 'Mystery Food',
      nutrition: {
        energyKcal: 150,
        fat: 2,
        saturatedFat: 0.5,
        sugars: 4,
        salt: 0.2,
      },
      allergens: [],
    };

    const input = createEngineInput(productWithoutIngredients);
    const result = evaluateProduct(input);

    expect(result.dataQuality.ingredientsAvailable).toBe(false);
    expect(result.regulatoryAlerts).toEqual([]);
    expect(result.generalScore).not.toBeNull();
  });
});

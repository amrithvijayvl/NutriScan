/**
 * NutriScan — Ingredient Rules Tests
 *
 * Verifies:
 * - Ingredient text tokenization and position preservation
 * - Sugar alias matching & deduplication
 * - Sugar position rules (top 3 vs later)
 * - Sweetening syrup detection
 * - Whole grains, legumes, nuts/seeds bonuses
 * - Partially Hydrogenated Oils (PHO) penalty
 */

import {
  parseIngredients,
  evaluateIngredientRules,
  normalizeIngredient,
} from '../../src/engine/ingredientRules';

describe('Ingredient Rules Evaluator', () => {
  describe('parseIngredients & normalizeIngredient', () => {
    it('normalizes casing and removes punctuation', () => {
      expect(normalizeIngredient('  Whole Wheat Flour (Organic)!  ')).toBe('whole wheat flour organic');
    });

    it('parses comma-separated ingredient list into positional objects', () => {
      const text = 'Water, Sugar, Salt; Citric Acid';
      const parsed = parseIngredients(text);
      expect(parsed).toHaveLength(4);
      expect(parsed[0]).toEqual({ raw: 'Water', normalized: 'water', position: 0 });
      expect(parsed[1]).toEqual({ raw: 'Sugar', normalized: 'sugar', position: 1 });
      expect(parsed[2]).toEqual({ raw: 'Salt', normalized: 'salt', position: 2 });
      expect(parsed[3]).toEqual({ raw: 'Citric Acid', normalized: 'citric acid', position: 3 });
    });

    it('returns empty array for empty string', () => {
      expect(parseIngredients('')).toEqual([]);
      expect(parseIngredients('   ')).toEqual([]);
    });
  });

  describe('Sugar & Syrup Rules', () => {
    it('fires ING_SUGAR_PRESENT and ING_SUGAR_TOP3 when sugar is in top 3', () => {
      const ingredients = parseIngredients('Whole oats, Brown sugar, Sunflower oil');
      const { contributions } = evaluateIngredientRules(ingredients);

      const present = contributions.find((c) => c.ruleId === 'ING_SUGAR_PRESENT');
      const top3 = contributions.find((c) => c.ruleId === 'ING_SUGAR_TOP3');

      expect(present).toBeDefined();
      expect(top3).toBeDefined();
      expect(present?.scoreImpact).toBe(-3);
      expect(top3?.scoreImpact).toBe(-3);
    });

    it('fires ING_SUGAR_PRESENT but NOT ING_SUGAR_TOP3 when sugar is beyond index 2', () => {
      const ingredients = parseIngredients('Oats, Almonds, Coconut, Raisins, Cane sugar');
      const { contributions } = evaluateIngredientRules(ingredients);

      const present = contributions.find((c) => c.ruleId === 'ING_SUGAR_PRESENT');
      const top3 = contributions.find((c) => c.ruleId === 'ING_SUGAR_TOP3');

      expect(present).toBeDefined();
      expect(top3).toBeUndefined();
    });

    it('deduplicates multiple sugar aliases (fires ING_SUGAR_PRESENT only once)', () => {
      const ingredients = parseIngredients('Water, Cane sugar, Invert syrup, Dextrose, Fructose');
      const { contributions } = evaluateIngredientRules(ingredients);

      const sugarPresentRules = contributions.filter((c) => c.ruleId === 'ING_SUGAR_PRESENT');
      expect(sugarPresentRules.length).toBe(1);
    });

    it('detects sweetening syrups (e.g. High Fructose Corn Syrup)', () => {
      const ingredients = parseIngredients('Water, High fructose corn syrup, Citric acid');
      const { contributions } = evaluateIngredientRules(ingredients);

      const syrup = contributions.find((c) => c.ruleId === 'ING_SWEETENING_SYRUP');
      const top3 = contributions.find((c) => c.ruleId === 'ING_SUGAR_TOP3');

      expect(syrup).toBeDefined();
      expect(syrup?.scoreImpact).toBe(-2);
      expect(top3).toBeDefined();
    });
  });

  describe('Grains, Legumes & Nuts', () => {
    it('detects whole grains and awards positive contribution', () => {
      const ingredients = parseIngredients('Whole grain rolled oats, Honey');
      const { contributions } = evaluateIngredientRules(ingredients);

      const wholeGrain = contributions.find((c) => c.ruleId === 'ING_WHOLE_GRAIN');
      expect(wholeGrain).toBeDefined();
      expect(wholeGrain?.scoreImpact).toBe(2);
    });

    it('detects refined grains in top 3', () => {
      const ingredients = parseIngredients('Enriched wheat flour, Water, Yeast');
      const { contributions } = evaluateIngredientRules(ingredients);

      const refinedPresent = contributions.find((c) => c.ruleId === 'ING_REFINED_GRAIN');
      const refinedTop3 = contributions.find((c) => c.ruleId === 'ING_REFINED_GRAIN_TOP3');

      expect(refinedPresent).toBeDefined();
      expect(refinedTop3).toBeDefined();
      expect(refinedPresent?.scoreImpact).toBe(-2);
      expect(refinedTop3?.scoreImpact).toBe(-2);
    });

    it('detects nuts and seeds', () => {
      const ingredients = parseIngredients('Almonds, Walnuts, Chia seeds');
      const { contributions } = evaluateIngredientRules(ingredients);

      const nut = contributions.find((c) => c.ruleId === 'ING_NUT_SEED');
      expect(nut).toBeDefined();
      expect(nut?.scoreImpact).toBe(1);
    });

    it('detects legumes', () => {
      const ingredients = parseIngredients('Chickpeas, Water, Sea salt');
      const { contributions } = evaluateIngredientRules(ingredients);

      const legume = contributions.find((c) => c.ruleId === 'ING_LEGUME');
      expect(legume).toBeDefined();
      expect(legume?.scoreImpact).toBe(1);
    });
  });

  describe('Partially Hydrogenated Oils (PHO)', () => {
    it('detects PHO and penalizes severely (-15 pts)', () => {
      const ingredients = parseIngredients('Corn meal, Partially hydrogenated soybean oil, Salt');
      const { contributions } = evaluateIngredientRules(ingredients);

      const pho = contributions.find((c) => c.ruleId === 'ING_PHO');
      expect(pho).toBeDefined();
      expect(pho?.scoreImpact).toBe(-15);
      expect(pho?.severity).toBe('high');
    });
  });

  describe('High Sodium Source', () => {
    it('identifies salt/soy sauce as high sodium source', () => {
      const ingredients = parseIngredients('Water, Soy sauce, Wheat');
      const { contributions } = evaluateIngredientRules(ingredients);

      const sodiumSrc = contributions.find((c) => c.ruleId === 'ING_HIGH_SODIUM_SOURCE');
      expect(sodiumSrc).toBeDefined();
    });
  });
});

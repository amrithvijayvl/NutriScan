/**
 * NutriScan — Nutrition Rules Tests
 *
 * Verifies:
 * - Sugar bands (<5g, [5,10], (10, 22.5], >22.5)
 * - Saturated fat bands (<3g, [3,5], (5, 10], >10)
 * - Sodium bands (<120mg, [120, 300], (300, 600], (600, 1000], >1000)
 * - Sodium derived from salt when sodium is missing
 * - Trans fat handling (missing ≠ 0, declared > 0 → -15)
 * - Fibre tiered bonuses (>=6g → +4, >=3g → +2, mutually exclusive)
 * - Protein tiered bonuses (>=10g → +2, >=5g → +1, mutually exclusive)
 * - Missing values do not crash and produce non-contributing suppressed records
 */

import {
  evaluateSugars,
  evaluateSaturatedFat,
  evaluateSodium,
  evaluateTransFat,
  evaluateFibre,
  evaluateProtein,
  evaluateEnergy,
  evaluateAllNutrition,
} from '../../src/engine/nutritionRules';

describe('Nutrition Rules Evaluator', () => {
  describe('Sugars', () => {
    it('applies no penalty for sugars < 5g', () => {
      const res = evaluateSugars({ sugars: 3.5 });
      expect(res.ruleId).toBe('NUT_SUGAR_01');
      expect(res.scoreImpact).toBe(0);
      expect(res.contributedToScore).toBe(false);
      expect(res.suppressionReason).toBe('threshold_not_met');
    });

    it('applies -2 for sugars in moderate band [5, 10]', () => {
      const res = evaluateSugars({ sugars: 5.0 });
      expect(res.ruleId).toBe('NUT_SUGAR_02');
      expect(res.scoreImpact).toBe(-2);
      expect(res.contributedToScore).toBe(true);
    });

    it('applies -7 for sugars in high band (10, 22.5]', () => {
      const res = evaluateSugars({ sugars: 15.0 });
      expect(res.ruleId).toBe('NUT_SUGAR_03');
      expect(res.scoreImpact).toBe(-7);
      expect(res.contributedToScore).toBe(true);
    });

    it('applies -12 for sugars in very high band > 22.5', () => {
      const res = evaluateSugars({ sugars: 30.0 });
      expect(res.ruleId).toBe('NUT_SUGAR_04');
      expect(res.scoreImpact).toBe(-12);
      expect(res.contributedToScore).toBe(true);
    });

    it('handles missing sugars gracefully without crashing', () => {
      const res = evaluateSugars({});
      expect(res.contributedToScore).toBe(false);
      expect(res.suppressionReason).toBe('nutrition_value_missing');
      expect(res.scoreImpact).toBe(0);
    });
  });

  describe('Saturated Fat', () => {
    it('applies 0 for saturated fat < 3g', () => {
      const res = evaluateSaturatedFat({ saturatedFat: 1.2 });
      expect(res.ruleId).toBe('NUT_SATFAT_01');
      expect(res.scoreImpact).toBe(0);
      expect(res.contributedToScore).toBe(false);
    });

    it('applies -2 for saturated fat in [3, 5]', () => {
      const res = evaluateSaturatedFat({ saturatedFat: 4.0 });
      expect(res.ruleId).toBe('NUT_SATFAT_02');
      expect(res.scoreImpact).toBe(-2);
      expect(res.contributedToScore).toBe(true);
    });

    it('applies -7 for saturated fat in (5, 10]', () => {
      const res = evaluateSaturatedFat({ saturatedFat: 8.5 });
      expect(res.ruleId).toBe('NUT_SATFAT_03');
      expect(res.scoreImpact).toBe(-7);
      expect(res.contributedToScore).toBe(true);
    });

    it('applies -12 for saturated fat > 10', () => {
      const res = evaluateSaturatedFat({ saturatedFat: 15.0 });
      expect(res.ruleId).toBe('NUT_SATFAT_04');
      expect(res.scoreImpact).toBe(-12);
      expect(res.contributedToScore).toBe(true);
    });
  });

  describe('Sodium', () => {
    it('applies no penalty for sodium < 120mg', () => {
      const { contribution } = evaluateSodium({ sodium: 90 });
      expect(contribution.ruleId).toBe('NUT_SODIUM_01');
      expect(contribution.scoreImpact).toBe(0);
      expect(contribution.contributedToScore).toBe(false);
    });

    it('applies -1 for sodium in [120, 300]', () => {
      const { contribution } = evaluateSodium({ sodium: 250 });
      expect(contribution.ruleId).toBe('NUT_SODIUM_02');
      expect(contribution.scoreImpact).toBe(-1);
    });

    it('applies -4 for sodium in (300, 600]', () => {
      const { contribution } = evaluateSodium({ sodium: 500 });
      expect(contribution.ruleId).toBe('NUT_SODIUM_03');
      expect(contribution.scoreImpact).toBe(-4);
    });

    it('applies -8 for sodium in (600, 1000]', () => {
      const { contribution } = evaluateSodium({ sodium: 850 });
      expect(contribution.ruleId).toBe('NUT_SODIUM_04');
      expect(contribution.scoreImpact).toBe(-8);
    });

    it('applies -12 for sodium > 1000mg', () => {
      const { contribution } = evaluateSodium({ sodium: 1200 });
      expect(contribution.ruleId).toBe('NUT_SODIUM_05');
      expect(contribution.scoreImpact).toBe(-12);
    });

    it('derives sodium from salt when sodium is missing (salt * 400)', () => {
      const { contribution, derived } = evaluateSodium({ salt: 1.5 }); // 1.5 * 400 = 600 mg
      expect(derived).toBe(true);
      expect(contribution.ruleId).toBe('NUT_SODIUM_03');
      expect(contribution.observedValue).toBe(600);
      expect(contribution.scoreImpact).toBe(-4);
    });

    it('prefers explicit sodium over salt', () => {
      const { contribution, derived } = evaluateSodium({ sodium: 100, salt: 2.0 });
      expect(derived).toBe(false);
      expect(contribution.observedValue).toBe(100);
      expect(contribution.ruleId).toBe('NUT_SODIUM_01');
    });
  });

  describe('Trans Fat', () => {
    it('does not assume zero when trans fat is undefined', () => {
      const res = evaluateTransFat({});
      expect(res.observedValue).toBeNull();
      expect(res.contributedToScore).toBe(false);
      expect(res.suppressionReason).toBe('nutrition_value_missing');
      expect(res.explanation).toContain('not available');
    });

    it('applies -15 penalty when trans fat is declared > 0', () => {
      const res = evaluateTransFat({ transFat: 0.5 });
      expect(res.scoreImpact).toBe(-15);
      expect(res.contributedToScore).toBe(true);
    });

    it('does not penalize when trans fat is declared as 0', () => {
      const res = evaluateTransFat({ transFat: 0 });
      expect(res.scoreImpact).toBe(0);
      expect(res.contributedToScore).toBe(false);
    });
  });

  describe('Fibre & Protein Tiered Rules', () => {
    it('awards +4 for fibre >= 6g (exclusive of lower tier)', () => {
      const res = evaluateFibre({ fiber: 7.0 });
      expect(res.ruleId).toBe('NUT_FIBRE_02');
      expect(res.scoreImpact).toBe(4);
      expect(res.contributedToScore).toBe(true);
    });

    it('awards +2 for fibre in [3, 6)', () => {
      const res = evaluateFibre({ fiber: 4.0 });
      expect(res.ruleId).toBe('NUT_FIBRE_01');
      expect(res.scoreImpact).toBe(2);
      expect(res.contributedToScore).toBe(true);
    });

    it('awards 0 for fibre < 3g', () => {
      const res = evaluateFibre({ fiber: 1.5 });
      expect(res.scoreImpact).toBe(0);
      expect(res.contributedToScore).toBe(false);
    });

    it('awards +2 for protein >= 10g', () => {
      const res = evaluateProtein({ protein: 12.0 });
      expect(res.ruleId).toBe('NUT_PROTEIN_02');
      expect(res.scoreImpact).toBe(2);
      expect(res.contributedToScore).toBe(true);
    });

    it('awards +1 for protein in [5, 10)', () => {
      const res = evaluateProtein({ protein: 7.5 });
      expect(res.ruleId).toBe('NUT_PROTEIN_01');
      expect(res.scoreImpact).toBe(1);
      expect(res.contributedToScore).toBe(true);
    });
  });

  describe('Energy Density', () => {
    it('penalizes very high energy > 550 kcal with -4', () => {
      const res = evaluateEnergy({ energyKcal: 580 });
      expect(res.ruleId).toBe('NUT_ENERGY_02');
      expect(res.scoreImpact).toBe(-4);
      expect(res.contributedToScore).toBe(true);
    });

    it('penalizes high energy (400, 550] with -2', () => {
      const res = evaluateEnergy({ energyKcal: 450 });
      expect(res.ruleId).toBe('NUT_ENERGY_01');
      expect(res.scoreImpact).toBe(-2);
      expect(res.contributedToScore).toBe(true);
    });

    it('does not penalize energy <= 400 kcal', () => {
      const res = evaluateEnergy({ energyKcal: 250 });
      expect(res.scoreImpact).toBe(0);
      expect(res.contributedToScore).toBe(false);
    });
  });

  describe('evaluateAllNutrition', () => {
    it('returns a comprehensive list of all nutrient rule assessments', () => {
      const result = evaluateAllNutrition({
        sugars: 4,
        saturatedFat: 2,
        sodium: 100,
        fiber: 5,
        protein: 8,
        energyKcal: 200,
        transFat: 0,
      });

      expect(result.contributions.length).toBe(7);
      expect(result.sodiumDerived).toBe(false);
    });
  });
});

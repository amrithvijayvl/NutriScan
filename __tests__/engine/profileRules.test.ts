/**
 * NutriScan — Profile Rules Tests
 *
 * Verifies:
 * - Session profile evaluation triggers
 * - Informational-only nature (no fake numeric scores)
 * - Diabetes profile (high sugars, low fiber, syrups)
 * - High blood pressure profile (sodium thresholds)
 * - High cholesterol profile (saturated fat, PHO)
 * - Weight management profile (energy density, sugar, low fiber)
 * - General profile returns empty findings
 */

import { evaluateProfile, PERSONALIZED_SCORE_UNAVAILABLE_REASON } from '../../src/engine/profileRules';
import { parseIngredients } from '../../src/engine/ingredientRules';

describe('Profile Rules Evaluator', () => {
  it('returns empty findings for general profile', () => {
    const findings = evaluateProfile('general', { sugars: 25 }, parseIngredients('Sugar, Flour'));
    expect(findings).toEqual([]);
  });

  describe('Diabetes Profile', () => {
    it('detects high sugars and added syrups for diabetes profile', () => {
      const findings = evaluateProfile(
        'diabetes',
        { sugars: 18, fiber: 1, carbohydrates: 35 },
        parseIngredients('High fructose corn syrup, Flour')
      );

      const highSugar = findings.find((f) => f.ruleId === 'PROF_DIA_SUGAR_HIGH');
      const lowFiber = findings.find((f) => f.ruleId === 'PROF_DIA_LOW_FIBRE');
      const syrup = findings.find((f) => f.ruleId === 'PROF_DIA_ADDED_SUGAR');

      expect(highSugar).toBeDefined();
      expect(lowFiber).toBeDefined();
      expect(syrup).toBeDefined();
    });
  });

  describe('High Blood Pressure Profile', () => {
    it('detects high sodium for blood pressure profile', () => {
      const findings = evaluateProfile(
        'highBloodPressure',
        { sodium: 750 },
        parseIngredients('Water, Salt')
      );

      const highSodium = findings.find((f) => f.ruleId === 'PROF_BP_SODIUM_VERY_HIGH');
      expect(highSodium).toBeDefined();
      expect(highSodium?.severity).toBe('high');
    });
  });

  describe('High Cholesterol Profile', () => {
    it('detects saturated fat and PHO for cholesterol profile', () => {
      const findings = evaluateProfile(
        'highCholesterol',
        { saturatedFat: 8 },
        parseIngredients('Partially hydrogenated palm oil, Salt')
      );

      const satFat = findings.find((f) => f.ruleId === 'PROF_CHOL_SATFAT_HIGH');
      const transFat = findings.find((f) => f.ruleId === 'PROF_CHOL_TRANSFAT');

      expect(satFat).toBeDefined();
      expect(transFat).toBeDefined();
    });
  });

  describe('Weight Management Profile', () => {
    it('detects low protein with high energy', () => {
      const findings = evaluateProfile(
        'weightManagement',
        { protein: 2, energyKcal: 480, sugars: 15, fiber: 1 },
        parseIngredients('Sugar, Oil, Starch')
      );

      const lowProteinHighEnergy = findings.find((f) => f.ruleId === 'PROF_WT_LOW_PROTEIN_HIGH_ENERGY');
      const highSugar = findings.find((f) => f.ruleId === 'PROF_WT_HIGH_SUGAR');

      expect(lowProteinHighEnergy).toBeDefined();
      expect(highSugar).toBeDefined();
    });
  });

  it('provides the standard clinical disclaimer reason for unavailable personalized score', () => {
    expect(PERSONALIZED_SCORE_UNAVAILABLE_REASON).toContain('clinical weights');
  });
});

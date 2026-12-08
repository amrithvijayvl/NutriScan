/**
 * NutriScan — Health Pattern Rules
 *
 * Pattern rules detect combinations of nutritional signals.
 * They generate explanations and severity levels.
 * Per specification: pattern rules do NOT add extra score penalties
 * unless an explicit scoreImpact is defined for them (currently all 0).
 */
import type { HealthPatternFinding, NormalizedNutrition, ParsedIngredient } from './types';
import { PHO_ALIASES, SUGAR_ALIASES, SWEETENING_SYRUP_ALIASES } from './ingredientRules';

function hasIngredient(ingredients: readonly ParsedIngredient[], aliases: ReadonlySet<string>): boolean {
  return ingredients.some((ing) => {
    const n = ing.normalized;
    if (aliases.has(n)) return true;
    for (const alias of aliases) {
      if (n.includes(alias)) return true;
    }
    return false;
  });
}

export function evaluateHealthPatterns(
  nutrition: NormalizedNutrition,
  ingredients: readonly ParsedIngredient[],
): readonly HealthPatternFinding[] {
  const patterns: HealthPatternFinding[] = [];

  const sugars = nutrition.sugars;
  const fiber = nutrition.fiber;
  const sodium = nutrition.sodium;
  const satFat = nutrition.saturatedFat;
  const transFat = nutrition.transFat;
  const energy = nutrition.energyKcal;

  // ── HP_HIGH_SUGAR_LOW_FIBRE ─────────────────────────────────────
  const sugarHigh = sugars !== undefined && sugars > 10;
  const fibreLow = fiber !== undefined && fiber < 3;

  const hasSugarIngredient = ingredients.length > 0 &&
    (hasIngredient(ingredients, SUGAR_ALIASES) || hasIngredient(ingredients, SWEETENING_SYRUP_ALIASES));

  if ((sugarHigh || hasSugarIngredient) && fibreLow) {
    const evidence: string[] = [];
    if (sugars !== undefined) evidence.push(`Sugars: ${sugars} g/100 g`);
    if (fiber !== undefined) evidence.push(`Fibre: ${fiber} g/100 g`);
    if (hasSugarIngredient) evidence.push('Added sugar ingredient detected');

    patterns.push({
      ruleId: 'HP_HIGH_SUGAR_LOW_FIBRE',
      label: 'High sugar with low fibre',
      severity: 'medium',
      explanation: 'High sugar content combined with low fibre may lead to rapid glucose absorption.',
      evidence,
      scoreImpact: 0,
    });
  }

  // ── HP_HIGH_SODIUM ──────────────────────────────────────────────
  const sodiumMg = sodium;
  if (sodiumMg !== undefined && sodiumMg > 300) {
    patterns.push({
      ruleId: 'HP_HIGH_SODIUM',
      label: 'High sodium',
      severity: sodiumMg > 600 ? 'high' : 'medium',
      explanation: `Sodium level (${sodiumMg.toFixed(0)} mg/100 g) is above recommended threshold of 300 mg/100 g.`,
      evidence: [`Sodium: ${sodiumMg.toFixed(0)} mg/100 g`],
      scoreImpact: 0,
    });
  }

  // ── HP_HIGH_SATFAT ──────────────────────────────────────────────
  if (satFat !== undefined && satFat > 5) {
    patterns.push({
      ruleId: 'HP_HIGH_SATFAT',
      label: 'High saturated fat',
      severity: satFat > 10 ? 'high' : 'medium',
      explanation: `Saturated fat (${satFat} g/100 g) exceeds the 5 g/100 g screening threshold.`,
      evidence: [`Saturated fat: ${satFat} g/100 g`],
      scoreImpact: 0,
    });
  }

  // ── HP_TRANS_FAT_OR_PHO ─────────────────────────────────────────
  const hasPHO = ingredients.length > 0 && hasIngredient(ingredients, PHO_ALIASES);
  if ((transFat !== undefined && transFat > 0) || hasPHO) {
    const evidence: string[] = [];
    if (transFat !== undefined && transFat > 0) evidence.push(`Trans fat: ${transFat} g/100 g`);
    if (hasPHO) evidence.push('Partially hydrogenated oil in ingredients');

    patterns.push({
      ruleId: 'HP_TRANS_FAT_OR_PHO',
      label: 'Trans fat or partially hydrogenated oil',
      severity: 'high',
      explanation: 'Trans fat or partially hydrogenated oils are associated with cardiovascular risk.',
      evidence,
      scoreImpact: 0,
    });
  }

  // ── HP_LOW_FIBRE ────────────────────────────────────────────────
  if (fiber !== undefined && fiber < 3) {
    patterns.push({
      ruleId: 'HP_LOW_FIBRE',
      label: 'Low dietary fibre',
      severity: 'low',
      explanation: `Fibre (${fiber} g/100 g) is below the 3 g/100 g threshold. Most healthy diets recommend higher fibre foods.`,
      evidence: [`Fibre: ${fiber} g/100 g`],
      scoreImpact: 0,
    });
  }

  // ── HP_ENERGY_DENSE_LOW_FIBRE ───────────────────────────────────
  if (energy !== undefined && energy > 400 && fiber !== undefined && fiber < 3) {
    patterns.push({
      ruleId: 'HP_ENERGY_DENSE_LOW_FIBRE',
      label: 'Energy dense with low fibre',
      severity: 'medium',
      explanation: `High energy density (${energy} kcal/100 g) with low fibre (${fiber} g/100 g) may promote overeating.`,
      evidence: [`Energy: ${energy} kcal/100 g`, `Fibre: ${fiber} g/100 g`],
      scoreImpact: 0,
    });
  }

  // ── HP_MULTI_PROCESSED_SIGNAL ───────────────────────────────────
  let processedSignalCount = 0;
  if (hasPHO) processedSignalCount++;
  if (hasSugarIngredient) processedSignalCount++;
  if (hasIngredient(ingredients, SWEETENING_SYRUP_ALIASES)) processedSignalCount++;
  if (ingredients.some((i) => i.normalized.includes('modified starch') || i.normalized.includes('modified corn starch'))) {
    processedSignalCount++;
  }

  if (processedSignalCount >= 2) {
    patterns.push({
      ruleId: 'HP_MULTI_PROCESSED_SIGNAL',
      label: 'Multiple food processing signals',
      severity: 'medium',
      explanation: `${processedSignalCount} processing-related ingredients detected, suggesting high food processing level.`,
      evidence: [`${processedSignalCount} processing signals identified`],
      scoreImpact: 0,
    });
  }

  return patterns;
}

/**
 * NutriScan — Profile Rule Evaluators (Session-only)
 *
 * Evaluates profile-specific triggers for four health profiles.
 * Profile findings are INFORMATIONAL only — they do NOT add to the
 * General Score because numeric weights have not been calibrated.
 *
 * Critical constraints (from spec):
 *  • NEVER invent numeric score adjustments for profile rules.
 *  • Profile selections are SESSION-ONLY — never persisted.
 *  • Profile findings are distinct from general findings — they
 *    provide additional context, not additional penalties.
 *  • Once approved weights exist, implement via isolated config.
 *
 * The Personalized Score is returned as null with an explicit reason.
 */
import type {
  ProfileFinding,
  HealthProfile,
  NormalizedNutrition,
  ParsedIngredient,
} from './types';
import {
  SUGAR_ALIASES,
  SWEETENING_SYRUP_ALIASES,
  REFINED_GRAIN_ALIASES,
  HIGH_SODIUM_SOURCE_ALIASES,
  PHO_ALIASES,
} from './ingredientRules';

function hasIngredientMatch(ingredients: readonly ParsedIngredient[], aliases: ReadonlySet<string>): boolean {
  return ingredients.some((ing) => {
    if (aliases.has(ing.normalized)) return true;
    for (const alias of aliases) {
      if (ing.normalized.includes(alias)) return true;
    }
    return false;
  });
}

function makeProfileFinding(
  ruleId: ProfileFinding['ruleId'],
  profile: HealthProfile,
  label: string,
  severity: ProfileFinding['severity'],
  explanation: string,
  evidence: string[],
): ProfileFinding {
  return { ruleId, profile, label, severity, explanation, evidence };
}

/** Explanation for unavailable personalized score */
export const PERSONALIZED_SCORE_UNAVAILABLE_REASON =
  'Personalized numeric score adjustments require calibrated clinical weights for each profile rule. ' +
  'These weights have not yet been approved and validated. ' +
  'The profile assessment above reflects the relevant triggers for your selected profile, ' +
  'but cannot produce a validated numeric personalized score at this time. ' +
  'The General Score above remains your primary quantitative screening result.';

// ── Profile: Diabetes ───────────────────────────────────────────
export function evaluateDiabetesProfile(
  nutrition: NormalizedNutrition,
  ingredients: readonly ParsedIngredient[],
): readonly ProfileFinding[] {
  const findings: ProfileFinding[] = [];
  const { sugars, fiber, carbohydrates } = nutrition;
  const hasIngData = ingredients.length > 0;

  // DIA_SUGAR_VERY_HIGH (check before HIGH — more specific)
  if (sugars !== undefined && sugars > 22.5) {
    findings.push(makeProfileFinding(
      'PROF_DIA_SUGAR_VERY_HIGH', 'diabetes',
      'Very high sugar',
      'high',
      `Total sugars (${sugars} g/100 g) are very high — significant concern for blood glucose management.`,
      [`Sugars: ${sugars} g/100 g`],
    ));
  } else if (sugars !== undefined && sugars > 10) {
    findings.push(makeProfileFinding(
      'PROF_DIA_SUGAR_HIGH', 'diabetes',
      'High sugar',
      'medium',
      `Total sugars (${sugars} g/100 g) exceed 10 g/100 g — relevant for blood glucose management.`,
      [`Sugars: ${sugars} g/100 g`],
    ));
  }

  // DIA_ADDED_SUGAR
  if (hasIngData && (
    hasIngredientMatch(ingredients, SUGAR_ALIASES) ||
    hasIngredientMatch(ingredients, SWEETENING_SYRUP_ALIASES)
  )) {
    findings.push(makeProfileFinding(
      'PROF_DIA_ADDED_SUGAR', 'diabetes',
      'Added sugar in ingredients',
      'medium',
      'Added or free sugar ingredient detected — may affect glycaemic response.',
      ['Added sugar ingredient'],
    ));
  }

  // DIA_HIGH_CARB_LOW_FIBRE (most specific — check before LOW_FIBRE)
  if (carbohydrates !== undefined && carbohydrates > 50 && fiber !== undefined && fiber < 3) {
    findings.push(makeProfileFinding(
      'PROF_DIA_HIGH_CARB_LOW_FIBRE', 'diabetes',
      'High carbohydrate, low fibre',
      'high',
      `Carbohydrates (${carbohydrates} g/100 g) are high and fibre (${fiber} g/100 g) is low — combined glycaemic concern.`,
      [`Carbohydrates: ${carbohydrates} g/100 g`, `Fibre: ${fiber} g/100 g`],
    ));
  } else if (carbohydrates !== undefined && carbohydrates > 30 && fiber !== undefined && fiber < 3) {
    // DIA_LOW_FIBRE (in high-carb context)
    findings.push(makeProfileFinding(
      'PROF_DIA_LOW_FIBRE', 'diabetes',
      'Low fibre in high-carbohydrate product',
      'medium',
      `Low fibre (${fiber} g/100 g) in a product with ${carbohydrates} g carbohydrates/100 g.`,
      [`Fibre: ${fiber} g/100 g`, `Carbohydrates: ${carbohydrates} g/100 g`],
    ));
  }

  // DIA_REFINED_CARB
  if (hasIngData && hasIngredientMatch(ingredients, REFINED_GRAIN_ALIASES) && fiber !== undefined && fiber < 3) {
    findings.push(makeProfileFinding(
      'PROF_DIA_REFINED_CARB', 'diabetes',
      'Refined carbohydrate',
      'medium',
      'Prominent refined grain ingredient detected alongside low fibre content.',
      ['Refined grain ingredient', `Fibre: ${fiber !== undefined ? fiber : 'unknown'} g/100 g`],
    ));
  }

  return findings;
}

// ── Profile: Blood Pressure ────────────────────────────────────
export function evaluateBloodPressureProfile(
  nutrition: NormalizedNutrition,
  ingredients: readonly ParsedIngredient[],
): readonly ProfileFinding[] {
  const findings: ProfileFinding[] = [];
  const { sodium, salt } = nutrition;
  const hasIngData = ingredients.length > 0;

  // Derive sodium in mg if needed
  const sodiumMg = sodium ?? (salt !== undefined ? salt * 400 : undefined);
  const usingSalt = sodium === undefined && salt !== undefined;

  // BP_SODIUM_EXTREME
  if (sodiumMg !== undefined && sodiumMg > 1000) {
    findings.push(makeProfileFinding(
      'PROF_BP_SODIUM_EXTREME', 'highBloodPressure',
      'Extreme sodium level',
      'high',
      `Sodium (${sodiumMg.toFixed(0)} mg/100 g${usingSalt ? ', derived from salt' : ''}) is extremely high.`,
      [`Sodium: ${sodiumMg.toFixed(0)} mg/100 g`],
    ));
  } else if (sodiumMg !== undefined && sodiumMg > 600) {
    findings.push(makeProfileFinding(
      'PROF_BP_SODIUM_VERY_HIGH', 'highBloodPressure',
      'Very high sodium',
      'high',
      `Sodium (${sodiumMg.toFixed(0)} mg/100 g${usingSalt ? ', derived from salt' : ''}) is very high.`,
      [`Sodium: ${sodiumMg.toFixed(0)} mg/100 g`],
    ));
  } else if (sodiumMg !== undefined && sodiumMg > 300) {
    findings.push(makeProfileFinding(
      'PROF_BP_SODIUM_HIGH', 'highBloodPressure',
      'High sodium',
      'medium',
      `Sodium (${sodiumMg.toFixed(0)} mg/100 g${usingSalt ? ', derived from salt' : ''}) exceeds 300 mg/100 g.`,
      [`Sodium: ${sodiumMg.toFixed(0)} mg/100 g`],
    ));
  }

  // BP_SALT_HIGH (when only salt is available as explicit value, no sodium)
  if (sodium === undefined && salt !== undefined && salt > 1.5) {
    findings.push(makeProfileFinding(
      'PROF_BP_SALT_HIGH', 'highBloodPressure',
      'High salt content',
      'high',
      `Salt content (${salt} g/100 g) exceeds 1.5 g/100 g threshold (sodium data unavailable).`,
      [`Salt: ${salt} g/100 g`],
    ));
  }

  // BP_SODIUM_SOURCE
  if (hasIngData && hasIngredientMatch(ingredients, HIGH_SODIUM_SOURCE_ALIASES)) {
    findings.push(makeProfileFinding(
      'PROF_BP_SODIUM_SOURCE', 'highBloodPressure',
      'Sodium-rich ingredient',
      'medium',
      'Prominent salt, soy sauce, stock, or similar high-sodium ingredient detected.',
      ['High-sodium ingredient detected'],
    ));
  }

  return findings;
}

// ── Profile: Cholesterol ───────────────────────────────────────
export function evaluateCholesterolProfile(
  nutrition: NormalizedNutrition,
  ingredients: readonly ParsedIngredient[],
): readonly ProfileFinding[] {
  const findings: ProfileFinding[] = [];
  const { saturatedFat, transFat, fiber } = nutrition;
  const hasIngData = ingredients.length > 0;

  // CHOL_SATFAT_VERY_HIGH
  if (saturatedFat !== undefined && saturatedFat > 10) {
    findings.push(makeProfileFinding(
      'PROF_CHOL_SATFAT_VERY_HIGH', 'highCholesterol',
      'Very high saturated fat',
      'high',
      `Saturated fat (${saturatedFat} g/100 g) is very high — high concern for LDL cholesterol.`,
      [`Saturated fat: ${saturatedFat} g/100 g`],
    ));
  } else if (saturatedFat !== undefined && saturatedFat > 5) {
    findings.push(makeProfileFinding(
      'PROF_CHOL_SATFAT_HIGH', 'highCholesterol',
      'High saturated fat',
      'medium',
      `Saturated fat (${saturatedFat} g/100 g) exceeds 5 g/100 g — relevant for cholesterol management.`,
      [`Saturated fat: ${saturatedFat} g/100 g`],
    ));
  }

  // CHOL_TRANSFAT
  const hasPHO = hasIngData && hasIngredientMatch(ingredients, PHO_ALIASES);
  if ((transFat !== undefined && transFat > 0) || hasPHO) {
    const evidence: string[] = [];
    if (transFat !== undefined && transFat > 0) evidence.push(`Trans fat: ${transFat} g/100 g`);
    if (hasPHO) evidence.push('Partially hydrogenated oil detected');
    findings.push(makeProfileFinding(
      'PROF_CHOL_TRANSFAT', 'highCholesterol',
      'Trans fat detected',
      'high',
      'Trans fat or PHO detected — strongly associated with LDL increase and HDL decrease.',
      evidence,
    ));
  }

  // CHOL_LOW_FIBRE
  if (fiber !== undefined && fiber < 3) {
    findings.push(makeProfileFinding(
      'PROF_CHOL_LOW_FIBRE', 'highCholesterol',
      'Low fibre',
      'low',
      `Fibre (${fiber} g/100 g) is below 3 g/100 g — soluble fibre helps reduce LDL cholesterol.`,
      [`Fibre: ${fiber} g/100 g`],
    ));
  }

  // CHOL_PALM_COCONUT (check for palm/coconut oil with high satfat)
  const palmCoconutAliases = new Set(['palm oil', 'palm kernel oil', 'coconut oil', 'coconut cream', 'coconut milk']);
  if (hasIngData && hasIngredientMatch(ingredients, palmCoconutAliases) && saturatedFat !== undefined && saturatedFat > 5) {
    findings.push(makeProfileFinding(
      'PROF_CHOL_PALM_COCONUT', 'highCholesterol',
      'Palm or coconut oil with high saturated fat',
      'medium',
      'Prominent palm or coconut oil detected alongside high saturated fat content.',
      ['Palm/coconut fat ingredient', `Saturated fat: ${saturatedFat} g/100 g`],
    ));
  }

  return findings;
}

// ── Profile: Weight Management ─────────────────────────────────
export function evaluateWeightProfile(
  nutrition: NormalizedNutrition,
  _ingredients: readonly ParsedIngredient[],
): readonly ProfileFinding[] {
  const findings: ProfileFinding[] = [];
  const { energyKcal, sugars, fiber, protein } = nutrition;

  // WT_VERY_ENERGY_DENSE (check before ENERGY_DENSE)
  if (energyKcal !== undefined && energyKcal > 550) {
    findings.push(makeProfileFinding(
      'PROF_WT_VERY_ENERGY_DENSE', 'weightManagement',
      'Very energy dense',
      'high',
      `Energy density (${energyKcal} kcal/100 g) is very high — may significantly contribute to energy intake.`,
      [`Energy: ${energyKcal} kcal/100 g`],
    ));
  } else if (energyKcal !== undefined && energyKcal > 400) {
    findings.push(makeProfileFinding(
      'PROF_WT_ENERGY_DENSE', 'weightManagement',
      'Energy dense',
      'medium',
      `Energy density (${energyKcal} kcal/100 g) exceeds 400 kcal/100 g.`,
      [`Energy: ${energyKcal} kcal/100 g`],
    ));
  }

  // WT_HIGH_SUGAR
  if (sugars !== undefined && sugars > 10) {
    findings.push(makeProfileFinding(
      'PROF_WT_HIGH_SUGAR', 'weightManagement',
      'High sugar',
      'medium',
      `Sugars (${sugars} g/100 g) exceed 10 g/100 g — may affect satiety and calorie intake.`,
      [`Sugars: ${sugars} g/100 g`],
    ));
  }

  // WT_LOW_FIBRE
  if (fiber !== undefined && fiber < 3) {
    findings.push(makeProfileFinding(
      'PROF_WT_LOW_FIBRE', 'weightManagement',
      'Low fibre',
      'low',
      `Fibre (${fiber} g/100 g) is low — higher fibre supports satiety.`,
      [`Fibre: ${fiber} g/100 g`],
    ));
  }

  // WT_LOW_PROTEIN_HIGH_ENERGY
  if (protein !== undefined && protein < 5 && energyKcal !== undefined && energyKcal > 400) {
    findings.push(makeProfileFinding(
      'PROF_WT_LOW_PROTEIN_HIGH_ENERGY', 'weightManagement',
      'Low protein with high energy',
      'medium',
      `Low protein (${protein} g/100 g) combined with high energy density (${energyKcal} kcal/100 g) — reduced satiety per calorie.`,
      [`Protein: ${protein} g/100 g`, `Energy: ${energyKcal} kcal/100 g`],
    ));
  }

  return findings;
}

/**
 * Evaluate the active health profile and return findings.
 * Profile findings never duplicate the general score — they add context.
 */
export function evaluateProfile(
  profile: HealthProfile,
  nutrition: NormalizedNutrition,
  ingredients: readonly ParsedIngredient[],
): readonly ProfileFinding[] {
  switch (profile) {
    case 'diabetes':
      return evaluateDiabetesProfile(nutrition, ingredients);
    case 'highBloodPressure':
      return evaluateBloodPressureProfile(nutrition, ingredients);
    case 'highCholesterol':
      return evaluateCholesterolProfile(nutrition, ingredients);
    case 'weightManagement':
      return evaluateWeightProfile(nutrition, ingredients);
    case 'general':
    default:
      return [];
  }
}

/**
 * NutriScan — Product Evaluation Orchestrator
 *
 * Takes a normalized EngineProductInput and produces a complete,
 * deterministic EvaluationResult. This is the single entry point
 * for the rule engine.
 *
 * Order:
 *  1. Data quality (must run first — gates confidence)
 *  2. Nutrition rules
 *  3. Ingredient rules (blocked if no ingredients)
 *  4. Health patterns
 *  5. Dietary screening (blocked if no ingredients)
 *  6. Profile rules
 *  7. Regulatory alerts (blocked if no ingredients)
 *  8. Score calculation
 *  9. Assemble result
 */
import type {
  EngineProductInput,
  EvaluationResult,
  HealthProfile,
  RuleContribution,
  AdditiveFinding,
  RegulatoryAlert,
} from './types';
import type { ProductSourceMetadata } from '../services/ocr/types';
import { validateDataQuality } from './dataQuality';
import { evaluateAllNutrition } from './nutritionRules';
import { evaluateIngredientRules, parseIngredients } from './ingredientRules';
import { evaluateAdditives } from './additiveRules';
import { evaluateHealthPatterns } from './healthPatternRules';
import { evaluateDietaryScreening } from './dietaryRules';
import { evaluateProfile, PERSONALIZED_SCORE_UNAVAILABLE_REASON } from './profileRules';
import { evaluateRegulatoryAlerts } from './regulatoryRules';
import {
  calculateGeneralScore,
  buildScoreBreakdown,
  getTopReasons,
} from './scoreCalculator';
import { getScoreBand, RULE_ENGINE_VERSION } from './ruleRegistry';

/**
 * Run the complete NutriScan evaluation engine on a product.
 *
 * @param product - Normalized product input
 * @param profile - Active session profile (default 'general')
 * @returns Immutable EvaluationResult
 */
export function evaluateProduct(
  product: EngineProductInput,
  profile: HealthProfile = 'general',
): EvaluationResult {
  // ── Step 1: Data Quality ─────────────────────────────────────────
  const dataQuality = validateDataQuality(product);

  // ── Step 2: Nutrition Rules ──────────────────────────────────────
  const { contributions: nutritionContributions } = evaluateAllNutrition(product.nutrition);

  // ── Step 3: Ingredient Rules (guarded) ──────────────────────────
  let ingredientContributions: readonly RuleContribution[] = [];
  if (dataQuality.ingredientsAvailable) {
    const { contributions } = evaluateIngredientRules(product.ingredients);
    ingredientContributions = contributions;
  }

  // ── Step 4: Health Patterns ──────────────────────────────────────
  const healthPatterns = evaluateHealthPatterns(product.nutrition, product.ingredients);

  // ── Step 5: Dietary Screening (guarded) ─────────────────────────
  const dietaryFindings = evaluateDietaryScreening(product.ingredients, product.allergens);

  // ── Step 6: Profile Rules ────────────────────────────────────────
  const profileFindings = evaluateProfile(profile, product.nutrition, product.ingredients);

  // ── Step 7: Additives & Regulatory Alerts (guarded) ─────────────
  let additiveFindings: readonly AdditiveFinding[] = [];
  let additiveRegAlerts: readonly RegulatoryAlert[] = [];
  if (dataQuality.ingredientsAvailable) {
    const addRes = evaluateAdditives(product.ingredients);
    additiveFindings = addRes.findings;
    additiveRegAlerts = addRes.regulatoryAlerts;
  }

  const phoRegulatoryAlerts = dataQuality.ingredientsAvailable
    ? evaluateRegulatoryAlerts(product.ingredients)
    : [];

  const allRegulatoryAlerts: readonly RegulatoryAlert[] = [
    ...phoRegulatoryAlerts,
    ...additiveRegAlerts,
  ];

  // ── Step 8: Assemble All Contributions ──────────────────────────
  const allContributions: readonly RuleContribution[] = [
    ...nutritionContributions,
    ...ingredientContributions,
  ];

  // ── Step 9: Score Calculation ─────────────────────────────────────
  const generalScore = calculateGeneralScore(allContributions, dataQuality.confidence);
  const breakdown = buildScoreBreakdown(allContributions);
  const scoreBand = generalScore !== null ? getScoreBand(generalScore) : null;

  const activeContributions = allContributions.filter(
    (c) => c.contributedToScore && c.scoreImpact !== 0,
  );
  const topNegativeReasons = getTopReasons(allContributions, 'negative', 5);
  const topPositiveReasons = getTopReasons(allContributions, 'positive', 3);

  // ── Step 10: Assemble Result ─────────────────────────────────────
  return {
    barcode: product.barcode,
    evaluatedAt: product.evaluatedAt,
    ruleEngineVersion: RULE_ENGINE_VERSION,
    dataSource: product.dataSource,

    dataQuality,
    generalScore,
    scoreBand,

    contributions: allContributions,
    activeContributions,

    rawNegativeSum: breakdown.rawNegativeSum,
    cappedNegativeContribution: breakdown.cappedNegativeContribution,
    rawPositiveSum: breakdown.rawPositiveSum,
    cappedPositiveContribution: breakdown.cappedPositiveContribution,

    healthPatterns,
    dietaryFindings,
    profileFindings,
    activeProfile: profile,

    // Personalized score is intentionally null — see PERSONALIZED_SCORE_UNAVAILABLE_REASON
    personalizedScore: null,
    personalizedScoreUnavailableReason: PERSONALIZED_SCORE_UNAVAILABLE_REASON,

    regulatoryAlerts: allRegulatoryAlerts,
    additiveFindings,
    topNegativeReasons,
    topPositiveReasons,
  };
}

/**
 * Create a normalized EngineProductInput from the existing OFf Product model.
 * This adapter is the ONLY place where OFf types cross into engine types.
 */
export function createEngineInput(
  product: {
    barcode: string;
    name?: string;
    brand?: string;
    nutrition?: {
      energyKcal?: number;
      fat?: number;
      saturatedFat?: number;
      transFat?: number;
      carbohydrates?: number;
      sugars?: number;
      fiber?: number;
      protein?: number;
      salt?: number;
      sodium?: number;
    };
    ingredientsText?: string;
    allergens: readonly string[];
    sourceMetadata?: ProductSourceMetadata;
  },
): EngineProductInput {
  const nutrition = product.nutrition ?? {};

  let dataSourceLabel = 'Open Food Facts';
  if (product.sourceMetadata) {
    switch (product.sourceMetadata.dataSource) {
      case 'ocr_ingredients':
        dataSourceLabel = 'Packaging Scan (Ingredients)';
        break;
      case 'ocr_nutrition':
        dataSourceLabel = 'Packaging Scan (Nutrition)';
        break;
      case 'ocr_combined':
        dataSourceLabel = 'Packaging Scan (Full)';
        break;
      case 'manual':
        dataSourceLabel = 'Manual Entry';
        break;
      case 'hybrid':
        dataSourceLabel = 'Hybrid (API + Packaging Scan)';
        break;
      default:
        dataSourceLabel = 'Open Food Facts';
    }
  }

  return {
    barcode: product.barcode,
    name: product.name,
    brand: product.brand,
    isBeverage: false, // TODO: detect from category when OFf provides it
    nutrition: {
      energyKcal: nutrition.energyKcal,
      fat: nutrition.fat,
      saturatedFat: nutrition.saturatedFat,
      transFat: nutrition.transFat,
      carbohydrates: nutrition.carbohydrates,
      sugars: nutrition.sugars,
      fiber: nutrition.fiber,
      protein: nutrition.protein,
      salt: nutrition.salt,
      // Prefer sodium field; OFf supplies sodium in g/100g, convert to mg
      sodium: nutrition.sodium !== undefined
        ? (product.sourceMetadata ? nutrition.sodium : nutrition.sodium * 1000)
        : undefined,
    },
    ingredients: product.ingredientsText
      ? parseIngredients(product.ingredientsText)
      : [],
    ingredientsText: product.ingredientsText,
    allergens: product.allergens,
    dataSource: dataSourceLabel,
    evaluatedAt: new Date().toISOString(),
  };
}

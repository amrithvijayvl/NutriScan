/**
 * NutriScan — Data Quality Validator
 *
 * Runs before scoring. Evaluates the completeness and validity of
 * product data and returns a confidence level and list of issues.
 *
 * Rules:
 *  • Missing value ≠ zero. Absence must be tracked, not silently filled.
 *  • Negative nutrient values are invalid.
 *  • Saturated fat > total fat is impossible.
 *  • Sugar > carbohydrates is a flag (may occur in some reporting conventions, but flagged).
 *  • >30% of core nutrition fields missing → LOW confidence.
 *  • Missing ingredients → ingredient evaluation blocked.
 *  • INVALID confidence → no numeric score shown.
 */
import type {
  DataQualityResult,
  DataQualityIssue,
  DataConfidence,
  DataQualityFlag,
  EngineProductInput,
} from './types';
import { CORE_NUTRIENT_FIELDS } from './ruleRegistry';

/** Data staleness threshold in seconds (30 days) */
const STALE_THRESHOLD_SECONDS = 30 * 24 * 60 * 60;

function makeIssue(
  flag: DataQualityFlag,
  field: string,
  detail: string,
  severity: DataQualityIssue['severity'],
): DataQualityIssue {
  return { flag, field, detail, severity };
}

/**
 * Run data quality checks on a normalized product input.
 * Returns a DataQualityResult — always, even for completely empty data.
 */
export function validateDataQuality(product: EngineProductInput): DataQualityResult {
  const issues: DataQualityIssue[] = [];
  const n = product.nutrition;

  // ── Check core nutrient completeness ────────────────────────────
  let presentCount = 0;
  for (const field of CORE_NUTRIENT_FIELDS) {
    if (n[field] !== undefined) {
      presentCount++;
    }
  }
  const coreNutrientCompleteness = presentCount / CORE_NUTRIENT_FIELDS.length;

  if (coreNutrientCompleteness < 0.7) {
    issues.push(makeIssue(
      'DQ_MISSING_CORE_NUTRIENTS',
      'nutrition',
      `Only ${presentCount} of ${CORE_NUTRIENT_FIELDS.length} core nutrition fields are present (${Math.round(coreNutrientCompleteness * 100)}% completeness).`,
      'medium',
    ));
  }

  // ── Check for negative values (invalid) ──────────────────────────
  const nutrientEntries = Object.entries(n) as Array<[string, number | undefined]>;
  for (const [field, value] of nutrientEntries) {
    if (value !== undefined && value < 0) {
      issues.push(makeIssue(
        'DQ_NUMERIC_AMBIGUITY',
        field,
        `Nutrient "${field}" has a negative value (${value}), which is invalid.`,
        'high',
      ));
    }
  }

  // ── Impossible relationships ────────────────────────────────────
  if (n.saturatedFat !== undefined && n.fat !== undefined) {
    if (n.saturatedFat > n.fat + 0.001) { // Small tolerance for floating point
      issues.push(makeIssue(
        'DQ_IMPOSSIBLE_RELATION',
        'saturatedFat',
        `Saturated fat (${n.saturatedFat} g) exceeds total fat (${n.fat} g) — impossible relationship.`,
        'high',
      ));
    }
  }

  if (n.sugars !== undefined && n.carbohydrates !== undefined) {
    if (n.sugars > n.carbohydrates + 0.001) {
      issues.push(makeIssue(
        'DQ_IMPOSSIBLE_RELATION',
        'sugars',
        `Sugars (${n.sugars} g) exceeds carbohydrates (${n.carbohydrates} g) — flagged for review.`,
        'medium',
      ));
    }
  }

  // ── Check for missing ingredients ───────────────────────────────
  const ingredientsAvailable = product.ingredients.length > 0;
  if (!ingredientsAvailable) {
    issues.push(makeIssue(
      'DQ_NO_INGREDIENTS',
      'ingredients',
      'Ingredient list is unavailable. Ingredient, additive, and dietary rules cannot be evaluated.',
      'medium',
    ));
  }

  // ── Check data staleness ────────────────────────────────────────
  if (product.dataAgeSeconds !== undefined && product.dataAgeSeconds > STALE_THRESHOLD_SECONDS) {
    const daysOld = Math.round(product.dataAgeSeconds / 86400);
    issues.push(makeIssue(
      'DQ_SOURCE_STALE',
      'dataSource',
      `Product data is approximately ${daysOld} days old and may not reflect the current formulation.`,
      'low',
    ));
  }

  // ── Determine confidence ─────────────────────────────────────────
  const hasImpossibleRelation = issues.some((i) => i.flag === 'DQ_IMPOSSIBLE_RELATION');
  const hasNegativeValues = issues.some((i) => i.flag === 'DQ_NUMERIC_AMBIGUITY' && i.detail.includes('negative'));
  const hasMissingCore = coreNutrientCompleteness < 0.3;

  let confidence: DataConfidence;

  if (hasImpossibleRelation && hasNegativeValues) {
    // Contradictory data — cannot produce a valid score
    confidence = 'INVALID';
  } else if (hasMissingCore || (hasImpossibleRelation)) {
    confidence = 'LOW';
  } else if (coreNutrientCompleteness < 0.7 || !ingredientsAvailable) {
    confidence = 'MEDIUM';
  } else {
    confidence = 'HIGH';
  }

  return {
    confidence,
    issues,
    coreNutrientCompleteness,
    ingredientsAvailable,
  };
}

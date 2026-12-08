/**
 * NutriScan — Comparison Engine
 *
 * Pure, deterministic engine that analyzes 2 or 3 evaluated food products.
 *
 * Principles:
 *  - Uses the existing Rule Engine results — NEVER invents a secondary scoring formula.
 *  - Highlights higher-scoring product objectively based on actual rule impacts.
 *  - Generates transparent, evidence-based explanations (sugar differences, fibre bonuses, etc.).
 *  - Neutrally explains ties and close scores (≤ 2 points difference).
 *  - Handles missing data honestly ("Data unavailable", never treated as zero).
 *  - Respects data quality confidence.
 */

import type { Product } from '../../../services/openFoodFacts';
import type { EvaluationResult, HealthProfile } from '../../../engine/types';
import type {
  ComparisonSlot,
  ComparisonAnalysis,
  ComparisonOutcome,
  ComparisonProductSummary,
  NutrientComparisonRow,
} from '../types';

/**
 * Compare 2 or 3 evaluated products and produce a comprehensive analysis.
 */
export function compareEvaluatedProducts(
  slots: readonly ComparisonSlot[],
  activeProfile: HealthProfile = 'general',
): ComparisonAnalysis {
  const readySlots = slots.filter(
    (s): s is ComparisonSlot & { product: Product; evaluation: EvaluationResult } =>
      s.status === 'ready' && s.product !== null && s.evaluation !== null,
  );

  if (readySlots.length < 2) {
    throw new Error('Comparison requires at least 2 evaluated products.');
  }

  // 1. Build product summaries
  const summaries: ComparisonProductSummary[] = readySlots.map((slot) => {
    const p = slot.product;
    const e = slot.evaluation;

    const topPos = e.activeContributions
      .filter((c) => c.scoreImpact > 0)
      .map((c) => c.explanation);

    const topNeg = e.activeContributions
      .filter((c) => c.scoreImpact < 0)
      .map((c) => c.explanation);

    return {
      slotIndex: slot.slotIndex,
      product: p,
      evaluation: e,
      generalScore: e.generalScore,
      scoreBand: e.scoreBand,
      confidence: e.dataQuality.confidence,
      topPositiveReasons: topPos,
      topNegativeReasons: topNeg,
    };
  });

  // Sort summaries by score descending
  const sorted = [...summaries].sort((a, b) => {
    const scoreA = a.generalScore ?? -1;
    const scoreB = b.generalScore ?? -1;
    return scoreB - scoreA;
  });

  const first = sorted[0];
  const second = sorted[1];

  if (!first || !second) {
    throw new Error('Insufficient products for comparison ranking.');
  }

  // Check data quality caveats
  const hasInvalidData = summaries.some((s) => s.generalScore === null);
  const hasLowConfidence = summaries.some((s) => s.confidence === 'LOW');
  let dataQualityCaveat: string | null = null;

  if (hasInvalidData) {
    dataQualityCaveat =
      'One or more products has corrupted or physically contradictory nutrient data. General score could not be determined for all items.';
  } else if (hasLowConfidence) {
    dataQualityCaveat =
      'One or more products has incomplete nutrition data (>30% missing core fields). The comparison reflects available data but should be reviewed with caution.';
  }

  // 2. Determine outcome
  let outcome: ComparisonOutcome = 'winner';
  let winnerSlotIndex: number | null = first.slotIndex;
  let winnerProduct: Product | null = first.product;
  let headline = '';
  let explanation = '';

  const score1 = first.generalScore ?? 0;
  const score2 = second.generalScore ?? 0;
  const scoreDiff = score1 - score2;

  const name1 = first.product.name || `Product ${first.slotIndex + 1}`;
  const name2 = second.product.name || `Product ${second.slotIndex + 1}`;

  if (hasInvalidData) {
    outcome = 'close';
    winnerSlotIndex = null;
    winnerProduct = null;
    headline = 'Comparison Limited by Data Quality';
    explanation =
      'Due to missing or contradictory nutrient data, a validated screening winner cannot be determined.';
  } else if (scoreDiff === 0) {
    outcome = 'tie';
    winnerSlotIndex = null;
    winnerProduct = null;
    headline = `Tied General Score (${score1} / 100)`;
    explanation = `${name1} and ${name2} received the same NutriScan screening score of ${score1}/100. Review individual nutrient differences below to find the best choice for your dietary needs.`;
  } else if (scoreDiff <= 2) {
    outcome = 'close';
    winnerSlotIndex = first.slotIndex;
    winnerProduct = first.product;
    headline = `Closely Matched Scores (${score1} vs ${score2})`;
    explanation = `${name1} (${score1}/100) and ${name2} (${score2}/100) are very close in overall screening quality. Key differences lie in specific nutrient trade-offs detailed below.`;
  } else {
    outcome = 'winner';
    winnerSlotIndex = first.slotIndex;
    winnerProduct = first.product;
    headline = `${name1} has the higher screening score (${score1} vs ${score2})`;
    explanation = `${name1} scored ${scoreDiff} points higher under NutriScan's deterministic health rules.`;
  }

  // 3. Generate rule-grounded differentiators
  const differentiators = generateDifferentiators(first, second);

  // 4. Generate normalized nutrient comparison rows
  const nutrientRows = generateNutrientRows(summaries);

  return {
    outcome,
    winnerSlotIndex,
    winnerProduct,
    headline,
    explanation,
    differentiators,
    products: summaries,
    nutrientRows,
    dataQualityCaveat,
    activeProfile,
  };
}

/**
 * Generate evidence-based differentiation points between top 2 products.
 */
function generateDifferentiators(
  top: ComparisonProductSummary,
  runnerUp: ComparisonProductSummary,
): string[] {
  const points: string[] = [];

  const topNutr = top.product.nutrition ?? {};
  const runNutr = runnerUp.product.nutrition ?? {};
  const nameTop = top.product.name || 'Higher-scoring product';
  const nameRun = runnerUp.product.name || 'Alternative';

  // Sugar comparison
  if (topNutr.sugars !== undefined && runNutr.sugars !== undefined) {
    const diff = runNutr.sugars - topNutr.sugars;
    if (diff >= 3) {
      points.push(
        `${nameTop} has lower sugar: ${topNutr.sugars} g vs ${runNutr.sugars} g/100 g (${diff.toFixed(1)} g less per 100 g).`,
      );
    } else if (diff <= -3) {
      points.push(
        `${nameRun} has lower sugar (${runNutr.sugars} g vs ${topNutr.sugars} g/100 g).`,
      );
    }
  }

  // Saturated fat comparison
  if (topNutr.saturatedFat !== undefined && runNutr.saturatedFat !== undefined) {
    const diff = runNutr.saturatedFat - topNutr.saturatedFat;
    if (diff >= 2) {
      points.push(
        `${nameTop} contains less saturated fat: ${topNutr.saturatedFat} g vs ${runNutr.saturatedFat} g/100 g.`,
      );
    } else if (diff <= -2) {
      points.push(
        `${nameRun} contains less saturated fat: ${runNutr.saturatedFat} g vs ${topNutr.saturatedFat} g/100 g.`,
      );
    }
  }

  // Sodium comparison (mg)
  const topSodium = topNutr.sodium !== undefined
    ? topNutr.sodium * 1000 // OFf g -> mg
    : topNutr.salt !== undefined ? topNutr.salt * 400 : undefined;

  const runSodium = runNutr.sodium !== undefined
    ? runNutr.sodium * 1000
    : runNutr.salt !== undefined ? runNutr.salt * 400 : undefined;

  if (topSodium !== undefined && runSodium !== undefined) {
    const diff = runSodium - topSodium;
    if (diff >= 150) {
      points.push(
        `${nameTop} has lower sodium: ${topSodium.toFixed(0)} mg vs ${runSodium.toFixed(0)} mg/100 g.`,
      );
    } else if (diff <= -150) {
      points.push(
        `${nameRun} has lower sodium: ${runSodium.toFixed(0)} mg vs ${topSodium.toFixed(0)} mg/100 g.`,
      );
    }
  }

  // Fibre bonus comparison
  if (topNutr.fiber !== undefined && runNutr.fiber !== undefined) {
    const diff = topNutr.fiber - runNutr.fiber;
    if (diff >= 2) {
      points.push(
        `${nameTop} provides more dietary fibre: ${topNutr.fiber} g vs ${runNutr.fiber} g/100 g (+bonus points).`,
      );
    } else if (diff <= -2) {
      points.push(
        `${nameRun} provides more dietary fibre: ${runNutr.fiber} g vs ${topNutr.fiber} g/100 g.`,
      );
    }
  }

  // Whole grains vs refined grains
  const topWholeGrain = top.evaluation.contributions.some((c) => c.ruleId === 'ING_WHOLE_GRAIN');
  const runRefinedTop3 = runnerUp.evaluation.contributions.some(
    (c) => c.ruleId === 'ING_REFINED_GRAIN_TOP3',
  );

  if (topWholeGrain) {
    points.push(`${nameTop} contains beneficial whole grain ingredients.`);
  }
  if (runRefinedTop3) {
    points.push(`${nameRun} features refined flour/grain among its top 3 ingredients.`);
  }

  // Partially hydrogenated oil check
  const runPho = runnerUp.evaluation.contributions.some((c) => c.ruleId === 'ING_PHO');
  if (runPho) {
    points.push(`Warning: ${nameRun} contains partially hydrogenated oils (trans fat concern).`);
  }

  if (points.length === 0) {
    points.push('Both products share very similar nutritional metrics and ingredient profiles.');
  }

  return points;
}

interface NutrientDef {
  key: string;
  label: string;
  unit: string;
  getValue: (p: Product) => number | null;
  formatValue: (val: number | null) => string;
  bestMode: 'lower' | 'higher' | 'neutral';
}

const COMPARISON_NUTRIENTS: NutrientDef[] = [
  {
    key: 'energyKcal',
    label: 'Energy',
    unit: 'kcal/100g',
    getValue: (p) => p.nutrition?.energyKcal ?? null,
    formatValue: (val) => (val !== null ? `${Math.round(val)} kcal` : 'Data unavailable'),
    bestMode: 'lower',
  },
  {
    key: 'sugars',
    label: 'Total Sugars',
    unit: 'g/100g',
    getValue: (p) => p.nutrition?.sugars ?? null,
    formatValue: (val) => (val !== null ? `${val} g` : 'Data unavailable'),
    bestMode: 'lower',
  },
  {
    key: 'addedSugars',
    label: 'Added Sugars',
    unit: 'g/100g',
    getValue: (p) => p.nutrition?.addedSugars ?? null,
    formatValue: (val) => (val !== null ? `${val} g` : 'Data unavailable'),
    bestMode: 'lower',
  },
  {
    key: 'fat',
    label: 'Total Fat',
    unit: 'g/100g',
    getValue: (p) => p.nutrition?.fat ?? null,
    formatValue: (val) => (val !== null ? `${val} g` : 'Data unavailable'),
    bestMode: 'neutral',
  },
  {
    key: 'saturatedFat',
    label: 'Saturated Fat',
    unit: 'g/100g',
    getValue: (p) => p.nutrition?.saturatedFat ?? null,
    formatValue: (val) => (val !== null ? `${val} g` : 'Data unavailable'),
    bestMode: 'lower',
  },
  {
    key: 'transFat',
    label: 'Trans Fat',
    unit: 'g/100g',
    getValue: (p) => p.nutrition?.transFat ?? null,
    formatValue: (val) => (val !== null ? `${val} g` : 'Data unavailable'),
    bestMode: 'lower',
  },
  {
    key: 'carbohydrates',
    label: 'Carbohydrates',
    unit: 'g/100g',
    getValue: (p) => p.nutrition?.carbohydrates ?? null,
    formatValue: (val) => (val !== null ? `${val} g` : 'Data unavailable'),
    bestMode: 'neutral',
  },
  {
    key: 'fiber',
    label: 'Dietary Fibre',
    unit: 'g/100g',
    getValue: (p) => p.nutrition?.fiber ?? null,
    formatValue: (val) => (val !== null ? `${val} g` : 'Data unavailable'),
    bestMode: 'higher',
  },
  {
    key: 'protein',
    label: 'Protein',
    unit: 'g/100g',
    getValue: (p) => p.nutrition?.protein ?? null,
    formatValue: (val) => (val !== null ? `${val} g` : 'Data unavailable'),
    bestMode: 'higher',
  },
  {
    key: 'sodium',
    label: 'Sodium',
    unit: 'mg/100g',
    getValue: (p) => {
      if (p.nutrition?.sodium !== undefined) return p.nutrition.sodium * 1000;
      if (p.nutrition?.salt !== undefined) return p.nutrition.salt * 400;
      return null;
    },
    formatValue: (val) => (val !== null ? `${Math.round(val)} mg` : 'Data unavailable'),
    bestMode: 'lower',
  },
  {
    key: 'salt',
    label: 'Salt',
    unit: 'g/100g',
    getValue: (p) => p.nutrition?.salt ?? null,
    formatValue: (val) => (val !== null ? `${val} g` : 'Data unavailable'),
    bestMode: 'lower',
  },
];

/**
 * Generate rows for the tabular nutrient comparison.
 */
function generateNutrientRows(
  summaries: readonly ComparisonProductSummary[],
): NutrientComparisonRow[] {
  return COMPARISON_NUTRIENTS.map((nutr) => {
    const rawValues = summaries.map((s) => ({
      slotIndex: s.slotIndex,
      productName: s.product.name || `Product ${s.slotIndex + 1}`,
      rawValue: nutr.getValue(s.product),
    }));

    // Determine best index if applicable
    let bestSlotIndex: number | null = null;
    const validValues = rawValues.filter((v): v is typeof v & { rawValue: number } => v.rawValue !== null);

    if (validValues.length >= 2) {
      if (nutr.bestMode === 'lower') {
        const minVal = Math.min(...validValues.map((v) => v.rawValue));
        const matching = validValues.filter((v) => v.rawValue === minVal);
        if (matching.length === 1 && matching[0]) {
          bestSlotIndex = matching[0].slotIndex;
        }
      } else if (nutr.bestMode === 'higher') {
        const maxVal = Math.max(...validValues.map((v) => v.rawValue));
        const matching = validValues.filter((v) => v.rawValue === maxVal);
        if (matching.length === 1 && matching[0] && maxVal > 0) {
          bestSlotIndex = matching[0].slotIndex;
        }
      }
    }

    const rowValues = rawValues.map((item) => ({
      slotIndex: item.slotIndex,
      productName: item.productName,
      rawValue: item.rawValue,
      formatted: nutr.formatValue(item.rawValue),
      isBest: bestSlotIndex !== null && item.slotIndex === bestSlotIndex,
    }));

    return {
      key: nutr.key,
      label: nutr.label,
      unit: nutr.unit,
      values: rowValues,
    };
  });
}

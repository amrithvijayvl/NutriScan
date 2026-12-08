/**
 * NutriScan — Score Calculator
 *
 * Takes all rule contributions, applies the documented caps,
 * and returns a final General Score with a full ledger.
 *
 * Formula (from spec):
 *   negativeContribution = max(sum of negative impacts, -60)
 *   positiveContribution = min(sum of positive impacts, +15)
 *   generalScore = clamp(100 + negativeContribution + positiveContribution, 0, 100)
 *
 * Score is ONLY calculated from contributions — never from UI state.
 * INVALID confidence → null score (never a fake number).
 */
import type { RuleContribution, DataConfidence } from './types';
import { NEGATIVE_CAP, POSITIVE_CAP } from './ruleRegistry';

/**
 * Clamp a value between min and max.
 * Uses integer arithmetic for final score to avoid floating-point confusion.
 */
function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

/**
 * Calculate the General Score from a list of contributions.
 *
 * @param contributions - All rule contributions (contributing and suppressed)
 * @param confidence - Data confidence level
 * @returns Score (0–100) or null when confidence is INVALID
 */
export function calculateGeneralScore(
  contributions: readonly RuleContribution[],
  confidence: DataConfidence,
): number | null {
  // INVALID data never gets a numeric score
  if (confidence === 'INVALID') return null;

  const activeContributions = contributions.filter((c) => c.contributedToScore);

  let negativeSum = 0;
  let positiveSum = 0;

  for (const c of activeContributions) {
    if (c.scoreImpact < 0) {
      negativeSum += c.scoreImpact;
    } else if (c.scoreImpact > 0) {
      positiveSum += c.scoreImpact;
    }
  }

  // Apply caps
  const cappedNeg = Math.max(negativeSum, NEGATIVE_CAP);
  const cappedPos = Math.min(positiveSum, POSITIVE_CAP);

  const raw = 100 + cappedNeg + cappedPos;
  return clamp(raw, 0, 100);
}

/** Get only contributions that affected the score */
export function getActiveContributions(contributions: readonly RuleContribution[]): readonly RuleContribution[] {
  return contributions.filter((c) => c.contributedToScore && c.scoreImpact !== 0);
}

/** Get top N reasons for the score, sorted by absolute impact descending */
export function getTopReasons(
  contributions: readonly RuleContribution[],
  polarity: 'negative' | 'positive',
  count = 3,
): readonly RuleContribution[] {
  return contributions
    .filter((c) => c.contributedToScore && (polarity === 'negative' ? c.scoreImpact < 0 : c.scoreImpact > 0))
    .sort((a, b) => Math.abs(b.scoreImpact) - Math.abs(a.scoreImpact))
    .slice(0, count);
}

/**
 * Build a score breakdown summary for debugging and explanation.
 */
export function buildScoreBreakdown(contributions: readonly RuleContribution[]): {
  rawNegativeSum: number;
  rawPositiveSum: number;
  cappedNegativeContribution: number;
  cappedPositiveContribution: number;
} {
  const active = contributions.filter((c) => c.contributedToScore);
  let negativeSum = 0;
  let positiveSum = 0;

  for (const c of active) {
    if (c.scoreImpact < 0) negativeSum += c.scoreImpact;
    else if (c.scoreImpact > 0) positiveSum += c.scoreImpact;
  }

  return {
    rawNegativeSum: negativeSum,
    rawPositiveSum: positiveSum,
    cappedNegativeContribution: Math.max(negativeSum, NEGATIVE_CAP),
    cappedPositiveContribution: Math.min(positiveSum, POSITIVE_CAP),
  };
}

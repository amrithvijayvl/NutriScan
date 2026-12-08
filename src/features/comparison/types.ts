/**
 * NutriScan — Product Comparison Types
 *
 * Domain types for comparing 2 or 3 food products:
 *  - Slot state machines (EMPTY, LOOKING_UP, EVALUATING, READY, ERROR, DUPLICATE)
 *  - Comparison outcomes (winner, tie, close)
 *  - Normalized nutrient differences
 *  - Explainable recommendation data
 */

import type { Product } from '../../services/openFoodFacts';
import type {
  EvaluationResult,
  ScoreBandConfig,
  DataConfidence,
  HealthProfile,
} from '../../engine/types';

export type ComparisonSlotStatus =
  | 'empty'
  | 'looking_up'
  | 'evaluating'
  | 'ready'
  | 'error'
  | 'duplicate';

export interface ComparisonSlot {
  readonly id: string;
  readonly slotIndex: number; // 0, 1, or 2
  readonly status: ComparisonSlotStatus;
  readonly barcode: string | null;
  readonly product: Product | null;
  readonly evaluation: EvaluationResult | null;
  readonly error: string | null;
}

export type ComparisonOutcome = 'winner' | 'tie' | 'close';

export interface NutrientComparisonRow {
  readonly key: string;
  readonly label: string;
  readonly unit: string;
  readonly values: Array<{
    readonly slotIndex: number;
    readonly productName: string;
    readonly rawValue: number | null; // null = unavailable
    readonly formatted: string;
    readonly isBest?: boolean;
  }>;
}

export interface ComparisonProductSummary {
  readonly slotIndex: number;
  readonly product: Product;
  readonly evaluation: EvaluationResult;
  readonly generalScore: number | null;
  readonly scoreBand: ScoreBandConfig | null;
  readonly confidence: DataConfidence;
  readonly topPositiveReasons: readonly string[];
  readonly topNegativeReasons: readonly string[];
}

export interface ComparisonAnalysis {
  readonly outcome: ComparisonOutcome;
  readonly winnerSlotIndex: number | null; // null if tie
  readonly winnerProduct: Product | null;
  readonly headline: string;
  readonly explanation: string;
  readonly differentiators: readonly string[];
  readonly products: readonly ComparisonProductSummary[];
  readonly nutrientRows: readonly NutrientComparisonRow[];
  readonly dataQualityCaveat: string | null;
  readonly activeProfile: HealthProfile;
}

/**
 * NutriScan — useEvaluation Hook
 *
 * Runs the rule engine on a Product and returns the EvaluationResult.
 * The evaluation is synchronous (pure computation) but wrapped in useMemo
 * so it only re-computes when inputs change.
 *
 * The hook does NOT trigger network requests — it only transforms data.
 */
import { useMemo } from 'react';
import { evaluateProduct, createEngineInput } from '../../../engine/evaluator';
import type { EvaluationResult, HealthProfile } from '../../../engine/types';
import type { Product } from '../../../services/openFoodFacts';

interface UseEvaluationResult {
  evaluation: EvaluationResult | null;
}

export function useEvaluation(
  product: Product | null,
  profile: HealthProfile = 'general',
): UseEvaluationResult {
  const evaluation = useMemo(() => {
    if (!product) return null;

    try {
      const input = createEngineInput(product);
      return evaluateProduct(input, profile);
    } catch {
      // Engine failures should never surface to the user as crashes.
      // Return null so the UI shows "evaluation unavailable".
      return null;
    }
  }, [product, profile]);

  return { evaluation };
}

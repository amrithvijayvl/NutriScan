/**
 * NutriScan — EvaluationPanel Component
 *
 * Master container for product evaluation presentation.
 * Orchestrates:
 *  1. Data quality warning banner
 *  2. General score hero panel with confidence & caps
 *  3. Explainable ledger breakdown (WhyThisScore)
 *  4. Health profile lens (session-only)
 *  5. Per-nutrient rule assessment card
 *  6. Ingredient analysis & additive alerts
 *  7. Dietary suitability & allergen screening
 *  8. Jurisdictional regulatory notices
 */
import React from 'react';
import { View, StyleSheet } from 'react-native';
import type { Product } from '../../services/openFoodFacts';
import type { EvaluationResult, HealthProfile } from '../../engine/types';
import { useSessionProfile } from '../../features/evaluation/hooks/useSessionProfile';
import { useEvaluation } from '../../features/evaluation/hooks/useEvaluation';

import { DataQualityBanner } from './DataQualityBanner';
import { ScorePanel } from './ScorePanel';
import { WhyThisScore } from './WhyThisScore';
import { ProfileFindings } from './ProfileFindings';
import { NutrientAssessmentCard } from './NutrientAssessmentCard';
import { IngredientInsights } from './IngredientInsights';
import { DietaryScreening } from './DietaryScreening';
import { RegulatoryAlerts } from './RegulatoryAlerts';
import { spacing } from '../../theme/spacing';

interface EvaluationPanelProps {
  product: Product;
  activeProfile?: HealthProfile;
  onSelectProfile?: (profile: HealthProfile) => void;
  evaluation?: EvaluationResult | null;
}

export function EvaluationPanel({
  product,
  activeProfile: propProfile,
  onSelectProfile: propSetProfile,
  evaluation: propEvaluation,
}: EvaluationPanelProps): React.JSX.Element | null {
  const localProfile = useSessionProfile();
  const activeProfile = propProfile ?? localProfile.activeProfile;
  const setProfile = propSetProfile ?? localProfile.setProfile;

  const localEval = useEvaluation(product, activeProfile);
  const evaluation = propEvaluation ?? localEval.evaluation;

  if (!evaluation) {
    return null;
  }

  return (
    <View style={styles.container}>
      {/* 1. Data Quality Banner (visible if medium, low, or invalid) */}
      <DataQualityBanner dataQuality={evaluation.dataQuality} />

      {/* 2. Hero Score Panel */}
      <ScorePanel
        score={evaluation.generalScore}
        scoreBand={evaluation.scoreBand}
        confidence={evaluation.dataQuality.confidence}
        rawNegativeSum={evaluation.rawNegativeSum}
        cappedNegativeContribution={evaluation.cappedNegativeContribution}
        rawPositiveSum={evaluation.rawPositiveSum}
        cappedPositiveContribution={evaluation.cappedPositiveContribution}
      />

      {/* 3. Why This Score — Explainable Ledger */}
      <WhyThisScore
        score={evaluation.generalScore}
        activeContributions={evaluation.activeContributions}
        rawNegativeSum={evaluation.rawNegativeSum}
        cappedNegativeContribution={evaluation.cappedNegativeContribution}
        rawPositiveSum={evaluation.rawPositiveSum}
        cappedPositiveContribution={evaluation.cappedPositiveContribution}
      />

      {/* 4. Session Health Profile Findings & Disclaimer */}
      <ProfileFindings
        activeProfile={activeProfile}
        profileFindings={evaluation.profileFindings}
        onSelectProfile={setProfile}
        disclaimerReason={evaluation.personalizedScoreUnavailableReason}
      />

      {/* 5. Per-Nutrient Rule Assessment */}
      <NutrientAssessmentCard contributions={evaluation.contributions} />

      {/* 6. Ingredient Analysis & Processing Warnings */}
      <IngredientInsights
        contributions={evaluation.contributions}
        ingredientsAvailable={evaluation.dataQuality.ingredientsAvailable}
        additiveFindings={evaluation.additiveFindings}
      />

      {/* 7. Dietary Suitability & Allergens */}
      <DietaryScreening
        findings={evaluation.dietaryFindings}
        allergens={evaluation.dataQuality.ingredientsAvailable ? product.allergens : []}
      />

      {/* 8. Jurisdictional Regulatory Alerts (Separated from scoring) */}
      <RegulatoryAlerts alerts={evaluation.regulatoryAlerts} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: spacing.lg,
  },
});

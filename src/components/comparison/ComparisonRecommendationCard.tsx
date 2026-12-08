/**
 * NutriScan — Comparison Recommendation Card
 *
 * Renders the deterministic comparison outcome and rule-based differentiators.
 *
 * Rules:
 *  - Better Match recommendation only when justified (outcome === 'winner')
 *  - Neutral handling for ties and closely matched scores (≤2 pts diff)
 *  - Maximum 3 important nutrient differences with visual icons
 *  - Transparent data quality caveat if confidence is low or invalid
 */
import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import type { ComparisonAnalysis } from '../../features/comparison/types';
import { colors, semantic } from '../../theme/colors';
import { typography as typo } from '../../theme/typography';
import { spacing, borderRadius, elevation } from '../../theme/spacing';

interface ComparisonRecommendationCardProps {
  analysis: ComparisonAnalysis;
}

function getDifferenceIcon(diff: string): {
  icon: keyof typeof Ionicons.glyphMap;
  color: string;
} {
  const lower = diff.toLowerCase();
  if (lower.includes('warning') || lower.includes('hydrogenated')) {
    return { icon: 'warning-outline', color: colors.warning.dark };
  }
  if (lower.includes('lower sugar') || lower.includes('less saturated fat') || lower.includes('lower sodium')) {
    return { icon: 'arrow-down-circle', color: colors.success.dark };
  }
  if (lower.includes('fibre') || lower.includes('whole grain') || lower.includes('protein')) {
    return { icon: 'arrow-up-circle', color: colors.success.dark };
  }
  return { icon: 'checkmark-circle-outline', color: colors.primary[700] };
}

export function ComparisonRecommendationCard({
  analysis,
}: ComparisonRecommendationCardProps): React.JSX.Element {
  const { outcome, headline, explanation, differentiators, dataQualityCaveat } = analysis;

  const isWinner = outcome === 'winner';
  const isTie = outcome === 'tie';
  const isClose = outcome === 'close';

  let iconName: keyof typeof Ionicons.glyphMap = 'ribbon-outline';
  let bannerBg: string = colors.primary[50];
  let bannerBorder: string = colors.primary[300];
  let iconColor: string = colors.primary[600];
  let outcomeLabel = isWinner ? 'Better Match Recommendation' : 'Comparison Outcome';

  if (isTie) {
    iconName = 'git-commit-outline';
    bannerBg = colors.neutral[50];
    bannerBorder = colors.neutral[300];
    iconColor = colors.neutral[700];
    outcomeLabel = 'Equal General Score (Tied)';
  } else if (isClose) {
    iconName = 'options-outline';
    bannerBg = colors.neutral[50];
    bannerBorder = colors.neutral[300];
    iconColor = colors.neutral[700];
    outcomeLabel = 'Closely Matched Scores (≤2 pts diff)';
  }

  // Maximum 3 important nutrient differences
  const displayDiffs = differentiators.slice(0, 3);

  return (
    <View style={[styles.card, { backgroundColor: bannerBg, borderColor: bannerBorder }]}>
      {/* Header with outcome icon */}
      <View style={styles.headerRow}>
        <View style={[styles.iconCircle, { backgroundColor: semantic.surface }]}>
          <Ionicons name={iconName} size={22} color={iconColor} />
        </View>
        <View style={styles.headerTextContainer}>
          <Text style={styles.outcomeLabel}>{outcomeLabel}</Text>
          <Text style={styles.headline}>{headline}</Text>
        </View>
      </View>

      {/* Explanation text */}
      <Text style={styles.explanationText}>{explanation}</Text>

      {/* Data Quality Caveat if applicable */}
      {dataQualityCaveat && (
        <View style={styles.caveatBox}>
          <Ionicons name="information-circle-outline" size={16} color={colors.warning.dark} />
          <Text style={styles.caveatText}>{dataQualityCaveat}</Text>
        </View>
      )}

      {/* Key Differences (Maximum 3) */}
      {displayDiffs.length > 0 && (
        <View style={styles.differentiatorsContainer}>
          <View style={styles.diffHeaderRow}>
            <Ionicons name="swap-horizontal-outline" size={15} color={semantic.textSecondary} />
            <Text style={styles.differentiatorsHeader}>Key Measured Differences (Max 3)</Text>
          </View>
          {displayDiffs.map((diff, index) => {
            const iconConfig = getDifferenceIcon(diff);
            return (
              <View key={index} style={styles.diffRow}>
                <Ionicons
                  name={iconConfig.icon}
                  size={16}
                  color={iconConfig.color}
                  style={styles.diffIcon}
                />
                <Text style={styles.diffText}>{diff}</Text>
              </View>
            );
          })}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: borderRadius.lg,
    padding: spacing.base,
    borderWidth: 1.5,
    marginBottom: spacing.base,
    ...elevation.sm,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    marginBottom: spacing.xs,
  },
  iconCircle: {
    width: 42,
    height: 42,
    borderRadius: 21,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.neutral[200],
  },
  headerTextContainer: {
    flex: 1,
  },
  outcomeLabel: {
    ...typo.labelSm,
    textTransform: 'uppercase',
    color: semantic.textSecondary,
    letterSpacing: 0.5,
    fontSize: 10,
    fontFamily: 'Inter_700Bold',
  },
  headline: {
    ...typo.headingSm,
    color: semantic.textPrimary,
    marginTop: 2,
    lineHeight: 20,
  },
  explanationText: {
    ...typo.bodyMd,
    color: semantic.textSecondary,
    lineHeight: 20,
    marginTop: spacing.xs,
    marginBottom: spacing.sm,
  },
  caveatBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: '#FFFBEB',
    padding: spacing.sm,
    borderRadius: borderRadius.sm,
    gap: spacing.xs,
    marginBottom: spacing.sm,
    borderWidth: 1,
    borderColor: '#FDE68A',
  },
  caveatText: {
    ...typo.caption,
    color: colors.warning.dark,
    flex: 1,
    lineHeight: 16,
  },
  differentiatorsContainer: {
    backgroundColor: semantic.surfaceRaised,
    borderRadius: borderRadius.md,
    padding: spacing.sm,
    borderWidth: 1,
    borderColor: colors.neutral[200],
    gap: spacing.xs,
  },
  diffHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginBottom: 2,
  },
  differentiatorsHeader: {
    ...typo.labelSm,
    color: semantic.textSecondary,
    fontSize: 11,
    letterSpacing: 0.3,
  },
  diffRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.xs,
    paddingVertical: 2,
  },
  diffIcon: {
    marginTop: 2,
  },
  diffText: {
    ...typo.bodySm,
    color: semantic.textPrimary,
    lineHeight: 18,
    flex: 1,
  },
});

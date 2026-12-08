/**
 * NutriScan — Product Comparison Card
 *
 * Detailed summary card for one product in a comparison session.
 * Displays:
 *  - Product image, name, brand
 *  - General Score / 100 with color-band styling
 *  - Confidence indicator
 *  - Main positive findings
 *  - Main concerns affecting the score
 */
import React from 'react';
import { View, Text, StyleSheet, Image } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import type { ComparisonProductSummary } from '../../features/comparison/types';
import { colors, semantic } from '../../theme/colors';
import { typography as typo } from '../../theme/typography';
import { spacing, borderRadius } from '../../theme/spacing';

interface ProductComparisonCardProps {
  summary: ComparisonProductSummary;
  isWinner?: boolean;
}

export function ProductComparisonCard({
  summary,
  isWinner = false,
}: ProductComparisonCardProps): React.JSX.Element {
  const { product, generalScore, scoreBand, confidence, topPositiveReasons, topNegativeReasons } =
    summary;

  const scoreText = generalScore !== null ? `${generalScore}` : 'N/A';
  const bandBg = scoreBand ? scoreBand.colorHex : colors.neutral[300];
  const bandColor = scoreBand ? scoreBand.textColorHex : '#FFFFFF';
  const bandLabel = scoreBand ? scoreBand.label : 'Unscored';

  return (
    <View
      style={[styles.card, isWinner && styles.winnerCard]}
      testID={`compare-product-card-${summary.slotIndex}`}
    >
      {/* Winner badge header */}
      {isWinner && (
        <View style={styles.winnerHeader}>
          <Ionicons name="ribbon" size={14} color={colors.primary[600]} />
          <Text style={styles.winnerText}>Highest General Score</Text>
        </View>
      )}

      {/* Main product identity */}
      <View style={styles.productRow}>
        {product.imageUrl ? (
          <Image source={{ uri: product.imageUrl }} style={styles.image} resizeMode="contain" />
        ) : (
          <View style={styles.imagePlaceholder}>
            <Ionicons name="fast-food-outline" size={24} color={colors.neutral[400]} />
          </View>
        )}

        <View style={styles.info}>
          <Text style={styles.name} numberOfLines={2}>
            {product.name || 'Unnamed Product'}
          </Text>
          {product.brand && (
            <Text style={styles.brand} numberOfLines={1}>
              {product.brand}
            </Text>
          )}

          {/* Score Badge */}
          <View style={styles.scoreRow}>
            <View style={[styles.scoreBadge, { backgroundColor: bandBg }]}>
              <Text style={[styles.scoreValue, { color: bandColor }]}>{scoreText}</Text>
              <Text style={[styles.scoreOutOf, { color: bandColor }]}>/100</Text>
            </View>
            <Text style={styles.bandLabel}>{bandLabel}</Text>
            <View style={styles.confidenceBadge}>
              <Text style={styles.confidenceText}>{confidence}</Text>
            </View>
          </View>
        </View>
      </View>

      {/* Findings Section */}
      <View style={styles.findingsSection}>
        {/* Positive findings */}
        {topPositiveReasons.length > 0 && (
          <View style={styles.findingGroup}>
            <View style={styles.findingTitleRow}>
              <Ionicons name="checkmark-circle" size={14} color={colors.success.main} />
              <Text style={styles.positiveTitle}>Positive Findings</Text>
            </View>
            {topPositiveReasons.slice(0, 2).map((reason, idx) => (
              <Text key={idx} style={styles.findingText}>
                • {reason}
              </Text>
            ))}
          </View>
        )}

        {/* Concerns */}
        {topNegativeReasons.length > 0 && (
          <View style={styles.findingGroup}>
            <View style={styles.findingTitleRow}>
              <Ionicons name="alert-circle" size={14} color={colors.warning.main} />
              <Text style={styles.negativeTitle}>Main Concerns</Text>
            </View>
            {topNegativeReasons.slice(0, 2).map((reason, idx) => (
              <Text key={idx} style={styles.findingText}>
                • {reason}
              </Text>
            ))}
          </View>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: semantic.surface,
    borderRadius: borderRadius.lg,
    padding: spacing.base,
    borderWidth: 1,
    borderColor: colors.neutral[200],
    marginBottom: spacing.md,
  },
  winnerCard: {
    borderColor: colors.primary[400],
    backgroundColor: '#FAFDFB',
  },
  winnerHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginBottom: spacing.xs,
    paddingBottom: 4,
    borderBottomWidth: 1,
    borderBottomColor: colors.primary[100],
  },
  winnerText: {
    ...typo.caption,
    color: colors.primary[700],
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  productRow: {
    flexDirection: 'row',
    gap: spacing.md,
    alignItems: 'center',
  },
  image: {
    width: 60,
    height: 60,
    borderRadius: borderRadius.md,
    backgroundColor: colors.neutral[100],
  },
  imagePlaceholder: {
    width: 60,
    height: 60,
    borderRadius: borderRadius.md,
    backgroundColor: colors.neutral[100],
    alignItems: 'center',
    justifyContent: 'center',
  },
  info: {
    flex: 1,
  },
  name: {
    ...typo.headingSm,
    color: semantic.textPrimary,
  },
  brand: {
    ...typo.caption,
    color: semantic.textSecondary,
    marginBottom: spacing.xs,
  },
  scoreRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    flexWrap: 'wrap',
  },
  scoreBadge: {
    flexDirection: 'row',
    alignItems: 'baseline',
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
    borderRadius: borderRadius.sm,
  },
  scoreValue: {
    ...typo.labelMd,
    fontWeight: '700',
  },
  scoreOutOf: {
    ...typo.caption,
    fontSize: 10,
    opacity: 0.9,
  },
  bandLabel: {
    ...typo.caption,
    fontWeight: '600',
    color: semantic.textPrimary,
  },
  confidenceBadge: {
    backgroundColor: colors.neutral[150],
    paddingHorizontal: spacing.xs,
    paddingVertical: 1,
    borderRadius: borderRadius.xs,
  },
  confidenceText: {
    ...typo.caption,
    fontSize: 10,
    color: semantic.textSecondary,
  },
  findingsSection: {
    marginTop: spacing.md,
    paddingTop: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.neutral[150],
    gap: spacing.sm,
  },
  findingGroup: {
    gap: 2,
  },
  findingTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginBottom: 2,
  },
  positiveTitle: {
    ...typo.caption,
    fontWeight: '700',
    color: colors.success.dark,
    textTransform: 'uppercase',
  },
  negativeTitle: {
    ...typo.caption,
    fontWeight: '700',
    color: colors.warning.dark,
    textTransform: 'uppercase',
  },
  findingText: {
    ...typo.bodySm,
    color: semantic.textSecondary,
    lineHeight: 18,
    paddingLeft: spacing.xs,
  },
});

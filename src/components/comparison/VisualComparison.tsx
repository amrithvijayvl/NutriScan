/**
 * NutriScan — Visual Comparison Components
 *
 * Implements side-by-side visual comparisons:
 *  1. Side-by-side product scores (with Better Match badge only when justified)
 *  2. Side-by-side horizontal comparison bars using the same scale for each nutrient
 */
import React from 'react';
import { Image, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import type {
  ComparisonOutcome,
  ComparisonProductSummary,
  NutrientComparisonRow,
} from '../../features/comparison/types';
import { colors, semantic } from '../../theme/colors';
import { borderRadius, elevation, spacing } from '../../theme/spacing';
import { typography as typo } from '../../theme/typography';
import { ComparisonBar } from '../ui/ComparisonBar';
import { DataSourceIndicator } from '../packaging/DataSourceIndicator';

const PRODUCT_THEME_COLORS = [
  { main: colors.primary[600], light: colors.primary[50], border: colors.primary[300] },
  { main: colors.info.dark, light: colors.info.light, border: colors.info.main },
  { main: '#7C3AED', light: '#EDE9FE', border: '#C4B5FD' },
] as const;

const PRIORITY_NUTRIENTS: Array<{
  key: string;
  label: string;
  icon: keyof typeof Ionicons.glyphMap;
  higherIsFavourable?: boolean;
}> = [
  { key: 'sugars', label: 'Total Sugars', icon: 'cube-outline' },
  { key: 'saturatedFat', label: 'Saturated Fat', icon: 'water-outline' },
  { key: 'sodium', label: 'Sodium', icon: 'flask-outline' },
  { key: 'fiber', label: 'Dietary Fibre', icon: 'leaf-outline', higherIsFavourable: true },
  { key: 'protein', label: 'Protein', icon: 'fitness-outline', higherIsFavourable: true },
];

// ── 1. Side-by-Side Product Scores ───────────────────────────────────

interface ScoreComparisonProps {
  products: readonly ComparisonProductSummary[];
  winnerSlotIndex?: number | null;
  outcome?: ComparisonOutcome;
}

export function ScoreComparison({
  products,
  winnerSlotIndex,
  outcome,
}: ScoreComparisonProps): React.JSX.Element {
  const isWinnerOutcome = outcome === 'winner';

  const cards = products.map((summary, index) => {
    const isWinner = isWinnerOutcome && summary.slotIndex === winnerSlotIndex;
    const band = summary.scoreBand;
    const score = summary.generalScore;
    const bandColor = band?.colorHex ?? colors.neutral[500];
    const productTheme = PRODUCT_THEME_COLORS[index] ?? PRODUCT_THEME_COLORS[0];

    const bandBg =
      band?.key === 'high'
        ? '#ECFDF5'
        : band?.key === 'moderate'
        ? '#FFFBEB'
        : band?.key === 'lower'
        ? '#FFF7ED'
        : band?.key === 'low'
        ? '#FEF2F2'
        : colors.neutral[100];

    return (
      <View
        key={summary.slotIndex}
        style={[
          styles.productScoreCard,
          products.length > 2 && styles.scrollScoreCard,
          isWinner && styles.winnerScoreCard,
          { borderTopColor: isWinner ? colors.primary[500] : productTheme.main },
        ]}
      >
        {/* Better Match Badge if justified */}
        {isWinner && (
          <View style={styles.betterMatchBadge}>
            <Ionicons name="ribbon" size={11} color={colors.primary[700]} />
            <Text style={styles.betterMatchText}>BETTER MATCH</Text>
          </View>
        )}

        {/* Product Identity */}
        <View style={styles.scoreProductIdentity}>
          <View style={styles.scoreImageFrame}>
            {summary.product.imageUrl ? (
              <Image
                source={{ uri: summary.product.imageUrl }}
                style={styles.scoreProductImage}
                resizeMode="contain"
              />
            ) : (
              <Ionicons name="fast-food-outline" size={20} color={colors.neutral[400]} />
            )}
          </View>
          <View style={styles.scoreProductDetails}>
            <DataSourceIndicator
              dataSource={summary.product.sourceMetadata?.dataSource ?? summary.evaluation?.dataSource}
              compact
            />
            {summary.product.brand && (
              <Text style={styles.scoreBrandText} numberOfLines={1}>
                {summary.product.brand}
              </Text>
            )}
            <Text style={styles.scoreProductName} numberOfLines={2}>
              {summary.product.name ?? `Product ${summary.slotIndex + 1}`}
            </Text>
          </View>
        </View>

        {/* Visual Score Badge */}
        <View style={[styles.visualScoreBadge, { backgroundColor: bandBg, borderColor: bandColor }]}>
          <View style={styles.scoreValueRow}>
            <Text style={[styles.scoreNumber, { color: bandColor }]}>
              {score === null || score === undefined ? '—' : Math.round(score)}
            </Text>
            <Text style={styles.scoreOutOfText}>/100</Text>
          </View>
          <Text style={[styles.scoreBandLabel, { color: bandColor }]} numberOfLines={1}>
            {band?.label ?? 'Unavailable'}
          </Text>
        </View>

        {/* Confidence Indicator */}
        <View style={styles.confidencePill}>
          <Ionicons
            name={summary.confidence === 'HIGH' ? 'shield-checkmark' : 'shield-outline'}
            size={11}
            color={summary.confidence === 'HIGH' ? colors.success.dark : colors.neutral[500]}
          />
          <Text style={styles.confidencePillText}>
            {summary.confidence === 'HIGH' ? 'High Confidence' : 'Med Confidence'}
          </Text>
        </View>
      </View>
    );
  });

  return (
    <View style={styles.sectionCard}>
      <View style={styles.sectionHeaderRow}>
        <View style={styles.sectionTitleWithIcon}>
          <Ionicons name="speedometer-outline" size={18} color={colors.primary[600]} />
          <Text style={styles.sectionTitle}>Product Scores Side by Side</Text>
        </View>
        <Text style={styles.sectionSubtitle}>Scale 0–100</Text>
      </View>

      {products.length > 2 ? (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.scoresScrollRow}
        >
          {cards}
        </ScrollView>
      ) : (
        <View style={styles.scoresRow}>
          {cards}
        </View>
      )}
    </View>
  );
}

// ── 2. Side-by-Side Horizontal Comparison Bars ──────────────────────

interface VisualNutrientComparisonProps {
  rows: readonly NutrientComparisonRow[];
  products: readonly ComparisonProductSummary[];
}

export function VisualNutrientComparison({
  rows,
  products,
}: VisualNutrientComparisonProps): React.JSX.Element | null {
  // Find priority nutrient rows that exist in the analysis
  const activeRows = PRIORITY_NUTRIENTS.map((p) => {
    const row = rows.find((r) => r.key === p.key);
    return row ? { ...p, row } : null;
  })
    .filter((item): item is typeof PRIORITY_NUTRIENTS[0] & { row: NutrientComparisonRow } => Boolean(item))
    .filter((item) => item.row.values.some((v) => v.rawValue !== null))
    .slice(0, 4);

  if (activeRows.length === 0) return null;

  return (
    <View style={styles.sectionCard}>
      <View style={styles.sectionHeaderRow}>
        <View style={styles.sectionTitleWithIcon}>
          <Ionicons name="bar-chart-outline" size={18} color={colors.primary[600]} />
          <Text style={styles.sectionTitle}>Key Nutrient Differences</Text>
        </View>
        <Text style={styles.sectionSubtitle}>Per 100g / 100ml</Text>
      </View>

      <Text style={styles.comparisonHelperText}>
        Side-by-side horizontal comparison bars using the same scale for each nutrient.
      </Text>

      {activeRows.map((nutrient) => {
        const validValues = nutrient.row.values.flatMap((v) => (v.rawValue === null ? [] : [v.rawValue]));
        const scaleMax = validValues.length > 0 ? Math.max(...validValues) : 1;
        const unit = nutrient.row.unit.split('/')[0] || '';

        return (
          <ComparisonBar
            key={nutrient.key}
            label={nutrient.label}
            icon={nutrient.icon}
            scaleMax={scaleMax}
            unit={unit}
            higherIsFavourable={nutrient.higherIsFavourable}
            products={nutrient.row.values.map((v, index) => {
              const productSummary = products.find((p) => p.slotIndex === v.slotIndex);
              const productTheme = PRODUCT_THEME_COLORS[index] ?? PRODUCT_THEME_COLORS[0];
              return {
                name: productSummary?.product.name ?? `Product ${v.slotIndex + 1}`,
                rawValue: v.rawValue,
                formatted: v.formatted,
                isBest: v.isBest,
                color: productTheme.main,
              };
            })}
          />
        );
      })}
    </View>
  );
}

// ── Styles ──────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  sectionCard: {
    backgroundColor: semantic.surfaceRaised,
    borderRadius: borderRadius.lg,
    padding: spacing.base,
    borderWidth: 1,
    borderColor: colors.neutral[200],
    marginBottom: spacing.base,
    ...elevation.sm,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.xs,
  },
  sectionTitleWithIcon: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  sectionTitle: {
    ...typo.headingSm,
    color: semantic.textPrimary,
  },
  sectionSubtitle: {
    ...typo.bodySm,
    color: semantic.textTertiary,
    fontSize: 11,
  },
  comparisonHelperText: {
    ...typo.bodySm,
    color: semantic.textSecondary,
    fontSize: 12,
    marginBottom: spacing.sm,
  },

  // ── Scores Row (Side-by-side) ─────────────────────────────────────
  scoresRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginTop: spacing.xs,
  },
  scoresScrollRow: {
    gap: spacing.sm,
    marginTop: spacing.xs,
    paddingRight: spacing.sm,
  },
  scrollScoreCard: {
    width: 148,
  },
  productScoreCard: {
    flex: 1,
    backgroundColor: colors.neutral[50],
    borderRadius: borderRadius.md,
    borderWidth: 1,
    borderColor: colors.neutral[200],
    borderTopWidth: 4,
    padding: spacing.sm,
    gap: spacing.xs,
    justifyContent: 'space-between',
  },
  winnerScoreCard: {
    backgroundColor: '#F0FDFA',
    borderColor: '#99F6E4',
  },
  betterMatchBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: '#CCFBF1',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: borderRadius.full,
    alignSelf: 'flex-start',
    marginBottom: 2,
  },
  betterMatchText: {
    ...typo.caption,
    fontSize: 9,
    fontFamily: 'Inter_700Bold',
    color: colors.primary[800],
    letterSpacing: 0.5,
  },
  scoreProductIdentity: {
    gap: 4,
  },
  scoreImageFrame: {
    width: 44,
    height: 44,
    borderRadius: borderRadius.sm,
    backgroundColor: colors.neutral[0],
    borderWidth: 1,
    borderColor: colors.neutral[200],
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  scoreProductImage: {
    width: '100%',
    height: '100%',
  },
  scoreProductDetails: {
    gap: 1,
  },
  scoreBrandText: {
    ...typo.caption,
    fontSize: 10,
    color: semantic.textTertiary,
    textTransform: 'uppercase',
  },
  scoreProductName: {
    ...typo.labelMd,
    color: semantic.textPrimary,
    fontSize: 13,
    lineHeight: 16,
    fontFamily: 'Inter_600SemiBold',
  },
  visualScoreBadge: {
    borderRadius: borderRadius.sm,
    borderWidth: 1,
    padding: spacing.xs,
    alignItems: 'center',
    marginTop: 4,
  },
  scoreValueRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
  },
  scoreNumber: {
    ...typo.displayMd,
    fontSize: 24,
    lineHeight: 28,
    fontFamily: 'Inter_700Bold',
  },
  scoreOutOfText: {
    ...typo.caption,
    fontSize: 10,
    color: semantic.textTertiary,
    marginLeft: 2,
  },
  scoreBandLabel: {
    ...typo.caption,
    fontSize: 11,
    fontFamily: 'Inter_600SemiBold',
    marginTop: 1,
  },
  confidencePill: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
    marginTop: 2,
  },
  confidencePillText: {
    ...typo.caption,
    fontSize: 10,
    color: semantic.textSecondary,
  },

  // ── Nutrient Comparison Blocks ────────────────────────────────────
  nutrientBlock: {
    paddingVertical: spacing.sm,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.neutral[200],
    gap: spacing.xs,
  },
  nutrientBlockHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  nutrientTitleLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  miniIconBox: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: colors.primary[50],
    alignItems: 'center',
    justifyContent: 'center',
  },
  nutrientBlockTitle: {
    ...typo.labelMd,
    color: semantic.textPrimary,
    fontFamily: 'Inter_600SemiBold',
  },
  sharedScaleLabel: {
    ...typo.bodySm,
    color: semantic.textTertiary,
    fontSize: 10,
  },
  barsContainer: {
    gap: spacing.sm,
    marginTop: 2,
  },
  productBarItem: {
    gap: 3,
  },
  barLabelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  productDotAndName: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    flex: 1,
  },
  productColorDot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
  },
  barProductName: {
    ...typo.bodySm,
    color: semantic.textSecondary,
    fontSize: 12,
  },
  barFormattedValue: {
    ...typo.bodySm,
    color: semantic.textPrimary,
    fontFamily: 'Inter_600SemiBold',
    fontSize: 12,
  },
  horizontalTrack: {
    height: 8,
    backgroundColor: colors.neutral[150],
    borderRadius: 4,
    overflow: 'hidden',
  },
  horizontalFill: {
    height: '100%',
    borderRadius: 4,
  },
  unavailablePattern: {
    height: '100%',
    backgroundColor: colors.neutral[200],
  },
  bestAdvantageRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    marginTop: 1,
  },
  bestPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: colors.success.light,
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: borderRadius.xs,
  },
  bestPillText: {
    ...typo.caption,
    fontSize: 10,
    fontFamily: 'Inter_600SemiBold',
    color: colors.success.dark,
  },
});

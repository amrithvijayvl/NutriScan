/**
 * NutriScan — Portion card ("what you would actually eat")
 *
 * Shown automatically when the data allows it; renders nothing otherwise.
 * The user never picks a basis — the score itself always stays per 100 g.
 */
import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import type { Product } from '../../services/openFoodFacts';
import { resolvePortion } from '../../features/portion/portion';
import { colors, semantic } from '../../theme/colors';
import { typography as typo } from '../../theme/typography';
import { spacing, borderRadius } from '../../theme/spacing';

export function PortionCard({ product }: { product: Product }): React.JSX.Element | null {
  const portion = React.useMemo(() => resolvePortion(product), [product]);
  if (!portion) return null;

  return (
    <View style={styles.card} testID="portion-card">
      <View style={styles.header}>
        <Ionicons name="restaurant-outline" size={18} color={colors.primary[600]} />
        <Text style={styles.title}>{portion.heading}</Text>
      </View>

      {portion.servingText && portion.kind === 'serving' && (
        <Text style={styles.meta}>Label serving: {portion.servingText}</Text>
      )}
      {portion.servingsPerPack !== undefined && (
        <Text style={styles.meta}>
          A full pack has about {portion.servingsPerPack} servings
          {portion.packText ? ` (${portion.packText})` : ''}.
        </Text>
      )}

      <View style={styles.rows}>
        {portion.nutrients.map((n) => (
          <View key={n.key} style={styles.row}>
            <Text style={styles.rowLabel}>{n.label}</Text>
            <Text style={[styles.rowValue, n.isHigh && styles.high]}>
              {n.value} {n.unit}
              {n.dailyPercent !== null ? `  ·  ${n.dailyPercent}% of daily` : ''}
            </Text>
          </View>
        ))}
      </View>

      <Text style={styles.footnote}>
        Daily share uses a 2,000 kcal reference diet. The score above is still per 100 g, so it
        stays comparable between products.
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: semantic.surfaceRaised,
    borderRadius: borderRadius.lg,
    borderWidth: 1,
    borderColor: semantic.border,
    padding: spacing.base,
    gap: spacing.sm,
  },
  header: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  title: { ...typo.labelLg, color: semantic.textPrimary, flexShrink: 1 },
  meta: { ...typo.bodySm, color: semantic.textSecondary },
  rows: { marginTop: spacing.xs, gap: spacing.xs },
  row: { flexDirection: 'row', justifyContent: 'space-between', gap: spacing.md },
  rowLabel: { ...typo.bodyMd, color: semantic.textSecondary },
  rowValue: { ...typo.labelMd, color: semantic.textPrimary, textAlign: 'right', flexShrink: 1 },
  high: { color: colors.warning.dark },
  footnote: { ...typo.bodySm, color: semantic.textTertiary, marginTop: spacing.xs },
});

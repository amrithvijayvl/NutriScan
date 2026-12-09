/**
 * NutriScan — "What you'd actually eat" comparison block.
 *
 * Ranking and scores stay per 100 g. This block only adds, automatically,
 * the real-world portion of each product and a note when pack sizes differ
 * a lot. Renders nothing when no product has portion data.
 */
import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import type { Product } from '../../services/openFoodFacts';
import { describePackSizeGap, resolvePortion } from '../../features/portion/portion';
import { colors, semantic } from '../../theme/colors';
import { typography as typo } from '../../theme/typography';
import { spacing, borderRadius } from '../../theme/spacing';

const SUMMARY_KEYS = ['sugars', 'fat', 'salt'] as const;

export function PortionComparison({
  products,
}: {
  products: readonly Product[];
}): React.JSX.Element | null {
  const rows = React.useMemo(
    () => products.map((product) => ({ product, portion: resolvePortion(product) })),
    [products],
  );
  const sizeNote = React.useMemo(() => describePackSizeGap(products), [products]);

  if (!rows.some((row) => row.portion !== null)) return null;

  return (
    <View style={styles.card} testID="portion-comparison">
      <View style={styles.header}>
        <Ionicons name="restaurant-outline" size={18} color={colors.primary[600]} />
        <Text style={styles.title}>What you'd actually eat</Text>
      </View>

      {sizeNote && <Text style={styles.note}>{sizeNote}</Text>}

      {rows.map(({ product, portion }, index) => (
        <View key={`${product.barcode}-${index}`} style={styles.row}>
          <Text style={styles.name} numberOfLines={1}>
            {product.name ?? `Product ${index + 1}`}
          </Text>
          {portion ? (
            <>
              <Text style={styles.portionLabel}>{portion.heading}</Text>
              <Text style={styles.values}>
                {SUMMARY_KEYS.map((key) => portion.nutrients.find((n) => n.key === key))
                  .filter((n): n is NonNullable<typeof n> => n !== undefined)
                  .map((n) => `${n.label} ${n.value} g`)
                  .join('  ·  ') || 'No sugar, fat or salt data'}
              </Text>
            </>
          ) : (
            <Text style={styles.unavailable}>Serving size not available</Text>
          )}
        </View>
      ))}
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
    gap: spacing.md,
  },
  header: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  title: { ...typo.labelLg, color: semantic.textPrimary },
  note: { ...typo.bodySm, color: semantic.textSecondary },
  row: { gap: 2 },
  name: { ...typo.labelMd, color: semantic.textPrimary },
  portionLabel: { ...typo.bodySm, color: semantic.textSecondary },
  values: { ...typo.bodyMd, color: semantic.textPrimary },
  unavailable: { ...typo.bodySm, color: semantic.textTertiary },
});

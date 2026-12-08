/**
 * NutriScan — Nutrient Comparison Table
 *
 * Renders normalized per-100-g nutrient values across 2 or 3 products.
 *
 * Rules:
 *  - Clear per-100g base indicator
 *  - Missing values explicitly marked "Data unavailable" (never interpreted as 0)
 *  - Objective best-value highlighting (e.g. lowest sugar/sodium, highest fibre/protein)
 *  - Clean responsive horizontal scroll or compact matrix layout
 */
import React from 'react';
import { View, Text, StyleSheet, ScrollView } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import type { NutrientComparisonRow, ComparisonProductSummary } from '../../features/comparison/types';
import { colors, semantic } from '../../theme/colors';
import { typography as typo } from '../../theme/typography';
import { spacing, borderRadius } from '../../theme/spacing';

interface NutrientComparisonTableProps {
  rows: readonly NutrientComparisonRow[];
  products: readonly ComparisonProductSummary[];
}

export function NutrientComparisonTable({
  rows,
  products,
}: NutrientComparisonTableProps): React.JSX.Element {
  return (
    <View style={styles.container}>
      <View style={styles.titleRow}>
        <View style={styles.titleWithIcon}>
          <Ionicons name="nutrition-outline" size={18} color={colors.primary[600]} />
          <Text style={styles.sectionTitle}>Nutrient Comparison</Text>
        </View>
        <Text style={styles.baseLabel}>per 100g / 100ml</Text>
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={true} style={styles.tableScroll}>
        <View style={styles.table}>
          {/* Table Header */}
          <View style={[styles.row, styles.headerRow]}>
            <View style={[styles.cell, styles.labelCell]}>
              <Text style={styles.headerText}>Nutrient</Text>
            </View>
            {products.map((p) => (
              <View key={p.slotIndex} style={[styles.cell, styles.valueCell]}>
                <Text style={styles.headerProductName} numberOfLines={2}>
                  {p.product.name || `Product ${p.slotIndex + 1}`}
                </Text>
              </View>
            ))}
          </View>

          {/* Table Data Rows */}
          {rows.map((row, idx) => {
            const isAlternate = idx % 2 === 1;
            return (
              <View
                key={row.key}
                style={[styles.row, isAlternate ? styles.alternateRow : null]}
              >
                <View style={[styles.cell, styles.labelCell]}>
                  <Text style={styles.rowLabel}>{row.label}</Text>
                  <Text style={styles.rowUnit}>{row.unit}</Text>
                </View>

                {row.values.map((v) => {
                  const isUnavailable = v.rawValue === null;
                  return (
                    <View key={v.slotIndex} style={[styles.cell, styles.valueCell]}>
                      {isUnavailable ? (
                        <Text style={styles.unavailableText}>Data unavailable</Text>
                      ) : (
                        <View style={styles.valueWithBadge}>
                          <Text
                            style={[
                              styles.valueText,
                              v.isBest && styles.bestValueText,
                            ]}
                          >
                            {v.formatted}
                          </Text>
                          {v.isBest && (
                            <View style={styles.bestPill}>
                              <Text style={styles.bestPillText}>Best</Text>
                            </View>
                          )}
                        </View>
                      )}
                    </View>
                  );
                })}
              </View>
            );
          })}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: semantic.surface,
    borderRadius: borderRadius.lg,
    padding: spacing.base,
    borderWidth: 1,
    borderColor: colors.neutral[200],
    marginBottom: spacing.lg,
  },
  titleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  titleWithIcon: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  sectionTitle: {
    ...typo.headingSm,
    color: semantic.textPrimary,
  },
  baseLabel: {
    ...typo.caption,
    color: semantic.textTertiary,
  },
  tableScroll: {
    marginHorizontal: -spacing.base,
    paddingHorizontal: spacing.base,
  },
  table: {
    minWidth: 320,
  },
  row: {
    flexDirection: 'row',
    borderBottomWidth: 1,
    borderBottomColor: colors.neutral[150],
    paddingVertical: spacing.sm,
    alignItems: 'center',
  },
  alternateRow: {
    backgroundColor: colors.neutral[50],
  },
  headerRow: {
    backgroundColor: colors.neutral[100],
    borderBottomWidth: 2,
    borderBottomColor: colors.neutral[200],
    paddingVertical: spacing.sm,
    borderRadius: borderRadius.xs,
  },
  cell: {
    justifyContent: 'center',
  },
  labelCell: {
    width: 120,
    paddingRight: spacing.sm,
  },
  valueCell: {
    width: 110,
    paddingHorizontal: spacing.xs,
    alignItems: 'center',
  },
  headerText: {
    ...typo.labelSm,
    color: semantic.textSecondary,
    textTransform: 'uppercase',
    fontWeight: '700',
  },
  headerProductName: {
    ...typo.labelSm,
    color: semantic.textPrimary,
    fontWeight: '700',
    textAlign: 'center',
  },
  rowLabel: {
    ...typo.bodySm,
    fontWeight: '600',
    color: semantic.textPrimary,
  },
  rowUnit: {
    ...typo.caption,
    color: semantic.textTertiary,
    fontSize: 10,
  },
  valueWithBadge: {
    alignItems: 'center',
    gap: 2,
  },
  valueText: {
    ...typo.bodySm,
    color: semantic.textPrimary,
  },
  bestValueText: {
    color: colors.success.dark,
    fontWeight: '700',
  },
  bestPill: {
    backgroundColor: colors.success.light,
    paddingHorizontal: 5,
    paddingVertical: 1,
    borderRadius: borderRadius.xs,
  },
  bestPillText: {
    ...typo.caption,
    fontSize: 9,
    color: colors.success.dark,
    fontWeight: '700',
  },
  unavailableText: {
    ...typo.caption,
    color: colors.neutral[400],
    fontStyle: 'italic',
    textAlign: 'center',
    fontSize: 10,
  },
});

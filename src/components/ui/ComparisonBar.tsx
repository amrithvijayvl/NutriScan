/**
 * NutriScan Design System — ComparisonBar
 *
 * Side-by-side horizontal comparison bars using the same scale for each nutrient.
 * Handles missing data honestly without arbitrary percentages.
 */
import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, semantic } from '../../theme/colors';
import { typography as typo } from '../../theme/typography';
import { spacing, borderRadius } from '../../theme/spacing';

export interface ComparisonProductValue {
  name: string;
  rawValue: number | null | undefined;
  formatted: string;
  isBest?: boolean;
  color: string;
}

interface ComparisonBarProps {
  label: string;
  icon: keyof typeof Ionicons.glyphMap;
  scaleMax: number;
  unit: string;
  higherIsFavourable?: boolean;
  products: readonly ComparisonProductValue[];
}

export function ComparisonBar({
  label,
  icon,
  scaleMax,
  unit,
  higherIsFavourable = false,
  products,
}: ComparisonBarProps): React.JSX.Element {
  const safeMax = scaleMax > 0 ? scaleMax : 1;

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.titleLeft}>
          <View style={styles.iconBox}>
            <Ionicons name={icon} size={14} color={colors.primary[700]} />
          </View>
          <Text style={styles.label}>{label}</Text>
        </View>
        <Text style={styles.scaleText}>
          Shared scale: 0–{Number.isInteger(scaleMax) ? scaleMax : scaleMax.toFixed(1)} {unit}
        </Text>
      </View>

      {/* Product Bars */}
      <View style={styles.barsList}>
        {products.map((p, idx) => {
          const isAvailable = p.rawValue !== null && p.rawValue !== undefined && !Number.isNaN(p.rawValue);
          const widthPercent = isAvailable
            ? Math.min(100, Math.max(4, (p.rawValue! / safeMax) * 100))
            : 0;

          return (
            <View key={idx} style={styles.productItem}>
              <View style={styles.labelRow}>
                <View style={styles.nameRow}>
                  <View style={[styles.dot, { backgroundColor: p.color }]} />
                  <Text style={styles.productName} numberOfLines={1}>
                    {p.name}
                  </Text>
                </View>
                <Text style={styles.valueText}>{isAvailable ? p.formatted : 'Data unavailable'}</Text>
              </View>

              {/* Bar track */}
              <View style={styles.track}>
                {isAvailable ? (
                  <View
                    style={[
                      styles.fill,
                      { width: `${widthPercent}%`, backgroundColor: p.color },
                    ]}
                  />
                ) : (
                  <View style={styles.unavailableFill} />
                )}
              </View>

              {/* Favourable badge */}
              {p.isBest && isAvailable && (
                <View style={styles.bestRow}>
                  <View style={styles.bestPill}>
                    <Ionicons
                      name={higherIsFavourable ? 'arrow-up-circle' : 'arrow-down-circle'}
                      size={11}
                      color={colors.success.dark}
                    />
                    <Text style={styles.bestPillText}>
                      {higherIsFavourable ? `Highest ${label}` : `Lowest ${label}`}
                    </Text>
                  </View>
                </View>
              )}
            </View>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingVertical: spacing.sm,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.neutral[200],
    gap: spacing.xs,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  titleLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  iconBox: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: colors.primary[50],
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: {
    ...typo.labelMd,
    color: semantic.textPrimary,
    fontFamily: 'Inter_600SemiBold',
  },
  scaleText: {
    ...typo.caption,
    color: semantic.textTertiary,
    fontSize: 10,
  },
  barsList: {
    gap: spacing.sm,
    marginTop: 2,
  },
  productItem: {
    gap: 3,
  },
  labelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    flex: 1,
  },
  dot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
  },
  productName: {
    ...typo.caption,
    color: semantic.textSecondary,
    fontSize: 12,
  },
  valueText: {
    ...typo.caption,
    color: semantic.textPrimary,
    fontFamily: 'Inter_600SemiBold',
    fontSize: 12,
  },
  track: {
    height: 8,
    backgroundColor: colors.neutral[150],
    borderRadius: 4,
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
    borderRadius: 4,
  },
  unavailableFill: {
    height: '100%',
    backgroundColor: colors.neutral[200],
  },
  bestRow: {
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


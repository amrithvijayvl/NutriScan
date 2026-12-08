/**
 * NutriScan — Data Source Indicator Component
 *
 * Shows where product information originated (Open Food Facts API,
 * Packaging Scan, Manual Entry, or Hybrid) with distinct iconography
 * and color accents.
 */
import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../../theme/colors';
import { fontFamily, fontSize } from '../../theme/typography';
import { spacing, borderRadius } from '../../theme/spacing';
import type { ProductDataSourceKind } from '../../services/ocr/types';

interface DataSourceIndicatorProps {
  readonly dataSource?: ProductDataSourceKind | string;
  readonly ingredientsConfidence?: number;
  readonly nutritionConfidence?: number;
  readonly compact?: boolean;
}

export function DataSourceIndicator({
  dataSource = 'api',
  ingredientsConfidence,
  nutritionConfidence,
  compact = false,
}: DataSourceIndicatorProps): React.JSX.Element {
  let label = 'Open Food Facts API';
  let iconName: keyof typeof Ionicons.glyphMap = 'globe-outline';
  let badgeBg: string = colors.neutral[100];
  let badgeColor: string = colors.neutral[700];
  let borderColor: string = colors.neutral[200];

  switch (dataSource) {
    case 'ocr_ingredients':
      label = 'Packaging Scan (Ingredients)';
      iconName = 'camera-outline';
      badgeBg = colors.primary[50];
      badgeColor = colors.primary[700];
      borderColor = colors.primary[200];
      break;
    case 'ocr_nutrition':
      label = 'Packaging Scan (Nutrition)';
      iconName = 'nutrition-outline';
      badgeBg = colors.primary[50];
      badgeColor = colors.primary[700];
      borderColor = colors.primary[200];
      break;
    case 'ocr_combined':
      label = 'Packaging Scan (Full Packaging)';
      iconName = 'document-text-outline';
      badgeBg = colors.success.light;
      badgeColor = colors.success.dark;
      borderColor = '#86EFAC';
      break;
    case 'manual':
      label = 'Manual Entry';
      iconName = 'create-outline';
      badgeBg = '#F3E8FF';
      badgeColor = '#6B21A8';
      borderColor = '#D8B4FE';
      break;
    case 'hybrid':
      label = 'Hybrid (API + Packaging Scan)';
      iconName = 'git-merge-outline';
      badgeBg = '#EEF2FF';
      badgeColor = '#3730A3';
      borderColor = '#C7D2FE';
      break;
    default:
      if (typeof dataSource === 'string' && dataSource.toLowerCase().includes('packaging')) {
        label = dataSource;
        iconName = 'camera-outline';
        badgeBg = colors.primary[50];
        badgeColor = colors.primary[700];
        borderColor = colors.primary[200];
      } else if (typeof dataSource === 'string' && dataSource.toLowerCase().includes('manual')) {
        label = dataSource;
        iconName = 'create-outline';
        badgeBg = '#F3E8FF';
        badgeColor = '#6B21A8';
        borderColor = '#D8B4FE';
      }
      break;
  }

  const avgConfidence =
    ingredientsConfidence !== undefined && nutritionConfidence !== undefined
      ? Math.round((ingredientsConfidence + nutritionConfidence) / 2)
      : ingredientsConfidence ?? nutritionConfidence;

  return (
    <View
      style={[
        styles.container,
        { backgroundColor: badgeBg, borderColor },
        compact && styles.compactContainer,
      ]}
      testID="data-source-indicator"
    >
      <Ionicons name={iconName} size={compact ? 14 : 16} color={badgeColor} />
      <Text style={[styles.label, { color: badgeColor }, compact && styles.compactLabel]}>
        {label}
      </Text>
      {avgConfidence !== undefined && (
        <View style={[styles.confidenceBadge, { backgroundColor: badgeColor }]}>
          <Text style={styles.confidenceText}>{`${avgConfidence}%`}</Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: borderRadius.full,
    borderWidth: 1,
    alignSelf: 'flex-start',
  },
  compactContainer: {
    paddingHorizontal: spacing.xs,
    paddingVertical: 2,
    gap: 4,
  },
  label: {
    fontFamily: fontFamily.medium,
    fontSize: fontSize.xs,
  },
  compactLabel: {
    fontSize: 11,
  },
  confidenceBadge: {
    paddingHorizontal: 4,
    paddingVertical: 1,
    borderRadius: borderRadius.sm,
    marginLeft: 2,
  },
  confidenceText: {
    fontFamily: fontFamily.bold,
    fontSize: 10,
    color: '#FFFFFF',
  },
});

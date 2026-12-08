/**
 * NutriScan — NutritionRow Component
 *
 * Single row within the nutrition card showing a nutrient
 * label, value, and unit.
 */
import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { colors, semantic } from '../../theme/colors';
import { typography as typo } from '../../theme/typography';
import { spacing } from '../../theme/spacing';

interface NutritionRowProps {
  label: string;
  value: number;
  unit: string;
  /** Whether to use the alternate (striped) background */
  alternate?: boolean;
  /** Whether this row is a sub-item (indented) */
  indent?: boolean;
}

export function NutritionRow({
  label,
  value,
  unit,
  alternate = false,
  indent = false,
}: NutritionRowProps): React.JSX.Element {
  // Format the value: show up to 2 decimal places, but remove trailing zeros
  const formattedValue = Number.isInteger(value)
    ? value.toString()
    : value.toFixed(2).replace(/\.?0+$/, '');

  return (
    <View
      style={[
        styles.row,
        alternate && styles.rowAlternate,
        indent && styles.rowIndented,
      ]}
      accessible
      accessibilityLabel={`${label}: ${formattedValue} ${unit}`}
    >
      <Text
        style={[
          styles.label,
          indent && styles.labelIndented,
        ]}
        numberOfLines={1}
      >
        {indent ? `  ${label}` : label}
      </Text>
      <Text style={styles.value}>
        {formattedValue} {unit}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.base,
    minHeight: 44,
  },
  rowAlternate: {
    backgroundColor: colors.neutral[50],
  },
  rowIndented: {
    paddingLeft: spacing.xl,
  },
  label: {
    ...typo.bodyMd,
    color: semantic.textPrimary,
    flex: 1,
  },
  labelIndented: {
    color: semantic.textSecondary,
  },
  value: {
    ...typo.labelMd,
    color: semantic.textPrimary,
    textAlign: 'right',
    minWidth: 80,
  },
});

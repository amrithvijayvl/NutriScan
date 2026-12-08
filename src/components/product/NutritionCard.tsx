/**
 * NutriScan — NutritionCard Component
 *
 * Card displaying nutrition facts per 100g.
 * Only shows values that are actually available from the API.
 * Never displays fake or calculated values.
 */
import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { NutritionRow } from './NutritionRow';
import { colors, semantic } from '../../theme/colors';
import { typography as typo } from '../../theme/typography';
import { spacing, borderRadius, elevation } from '../../theme/spacing';
import type { NutritionInfo } from '../../services/openFoodFacts';

interface NutritionCardProps {
  nutrition?: NutritionInfo;
}

/**
 * Definition of nutrition rows to display.
 * Each entry maps to a field in NutritionInfo.
 */
interface NutritionField {
  key: keyof NutritionInfo;
  label: string;
  unit: string;
  indent?: boolean;
}

const NUTRITION_FIELDS: readonly NutritionField[] = [
  { key: 'energyKcal', label: 'Energy', unit: 'kcal' },
  { key: 'energyKj', label: 'Energy', unit: 'kJ' },
  { key: 'fat', label: 'Fat', unit: 'g' },
  { key: 'saturatedFat', label: 'Saturated fat', unit: 'g', indent: true },
  { key: 'carbohydrates', label: 'Carbohydrates', unit: 'g' },
  { key: 'sugars', label: 'Sugars', unit: 'g', indent: true },
  { key: 'fiber', label: 'Fiber', unit: 'g' },
  { key: 'protein', label: 'Protein', unit: 'g' },
  { key: 'salt', label: 'Salt', unit: 'g' },
  { key: 'sodium', label: 'Sodium', unit: 'g' },
];

export function NutritionCard({ nutrition }: NutritionCardProps): React.JSX.Element {
  if (!nutrition) {
    return (
      <View style={styles.card}>
        <View style={styles.header}>
          <Ionicons name="nutrition-outline" size={20} color={colors.primary[500]} />
          <Text style={styles.title}>Nutrition Facts</Text>
        </View>
        <Text style={styles.unavailableText}>
          Nutrition information is not available for this product.
        </Text>
      </View>
    );
  }

  // Filter to only include fields with available values
  const availableFields = NUTRITION_FIELDS.filter(
    (field) => nutrition[field.key] !== undefined,
  );

  // If both kcal and kJ show the same "Energy" label, only show kcal
  // unless only kJ is available
  const hasKcal = nutrition.energyKcal !== undefined;
  const filteredFields = availableFields.filter(
    (field) => !(field.key === 'energyKj' && hasKcal),
  );

  if (filteredFields.length === 0) {
    return (
      <View style={styles.card}>
        <View style={styles.header}>
          <Ionicons name="nutrition-outline" size={20} color={colors.primary[500]} />
          <Text style={styles.title}>Nutrition Facts</Text>
        </View>
        <Text style={styles.unavailableText}>
          Nutrition information is not available for this product.
        </Text>
      </View>
    );
  }

  return (
    <View style={styles.card}>
      <View style={styles.header}>
        <Ionicons name="nutrition-outline" size={20} color={colors.primary[500]} />
        <Text style={styles.title}>Nutrition Facts</Text>
      </View>
      <Text style={styles.perServing}>Per 100 g</Text>

      <View style={styles.divider} />

      {filteredFields.map((field, index) => (
        <NutritionRow
          key={field.key}
          label={field.label}
          value={nutrition[field.key]!}
          unit={field.unit}
          alternate={index % 2 === 1}
          indent={field.indent}
        />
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
    overflow: 'hidden',
    ...elevation.sm,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.base,
    paddingTop: spacing.base,
    paddingBottom: spacing.xs,
  },
  title: {
    ...typo.headingMd,
    color: semantic.textPrimary,
  },
  perServing: {
    ...typo.bodySm,
    color: semantic.textTertiary,
    paddingHorizontal: spacing.base,
    paddingBottom: spacing.sm,
  },
  divider: {
    height: 1,
    backgroundColor: semantic.border,
  },
  unavailableText: {
    ...typo.bodyMd,
    color: semantic.textTertiary,
    paddingHorizontal: spacing.base,
    paddingVertical: spacing.lg,
    textAlign: 'center',
  },
});

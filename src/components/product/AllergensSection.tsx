/**
 * NutriScan — AllergensSection Component
 *
 * Displays allergen information as pill badges.
 * Only shows allergens returned by the API — never infers them.
 */
import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, semantic } from '../../theme/colors';
import { typography as typo } from '../../theme/typography';
import { spacing, borderRadius, elevation } from '../../theme/spacing';

interface AllergensSectionProps {
  allergens: readonly string[];
}

export function AllergensSection({
  allergens,
}: AllergensSectionProps): React.JSX.Element {
  const hasAllergens = allergens.length > 0;

  return (
    <View style={styles.card}>
      <View style={styles.header}>
        <Ionicons name="warning-outline" size={20} color={colors.warning.main} />
        <Text style={styles.title}>Allergens</Text>
      </View>

      {hasAllergens ? (
        <View style={styles.pillContainer}>
          {allergens.map((allergen, index) => (
            <View
              key={`${allergen}-${index}`}
              style={styles.pill}
              accessibilityLabel={`Allergen: ${allergen}`}
            >
              <Text style={styles.pillText}>{allergen}</Text>
            </View>
          ))}
        </View>
      ) : (
        <Text style={styles.unavailableText}>
          No allergen information available.
        </Text>
      )}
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
    ...elevation.sm,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  title: {
    ...typo.headingMd,
    color: semantic.textPrimary,
  },
  pillContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  pill: {
    backgroundColor: colors.warning.light,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs + 2,
    borderRadius: borderRadius.full,
  },
  pillText: {
    ...typo.labelSm,
    color: colors.warning.dark,
  },
  unavailableText: {
    ...typo.bodyMd,
    color: semantic.textTertiary,
    fontStyle: 'italic',
    textAlign: 'center',
    paddingVertical: spacing.sm,
  },
});

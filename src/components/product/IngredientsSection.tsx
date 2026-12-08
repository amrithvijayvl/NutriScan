/**
 * NutriScan — IngredientsSection Component
 *
 * Expandable/collapsible section displaying product ingredients.
 * Shows the raw ingredients text from Open Food Facts.
 * Never invents ingredients.
 */
import React, { useState } from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, semantic } from '../../theme/colors';
import { typography as typo } from '../../theme/typography';
import { spacing, borderRadius, elevation } from '../../theme/spacing';

interface IngredientsSectionProps {
  ingredientsText?: string;
}

export function IngredientsSection({
  ingredientsText,
}: IngredientsSectionProps): React.JSX.Element {
  const [expanded, setExpanded] = useState(false);
  const hasIngredients = Boolean(ingredientsText?.trim());

  return (
    <View style={styles.card}>
      <Pressable
        onPress={() => setExpanded((prev) => !prev)}
        style={({ pressed }) => [
          styles.header,
          pressed && styles.headerPressed,
        ]}
        accessibilityRole="button"
        accessibilityState={{ expanded }}
        accessibilityLabel={`Ingredients, ${expanded ? 'collapse' : 'expand'}`}
        testID="ingredients-toggle"
      >
        <View style={styles.headerLeft}>
          <Ionicons name="list-outline" size={20} color={colors.primary[500]} />
          <Text style={styles.title}>Ingredients</Text>
        </View>
        <Ionicons
          name={expanded ? 'chevron-up' : 'chevron-down'}
          size={20}
          color={colors.neutral[400]}
        />
      </Pressable>

      {expanded && (
        <View style={styles.content}>
          <View style={styles.divider} />
          {hasIngredients ? (
            <Text style={styles.ingredientsText} selectable>
              {ingredientsText}
            </Text>
          ) : (
            <Text style={styles.unavailableText}>
              Ingredients information is not available.
            </Text>
          )}
        </View>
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
    overflow: 'hidden',
    ...elevation.sm,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.base,
    paddingVertical: spacing.md,
    minHeight: 52,
  },
  headerPressed: {
    backgroundColor: colors.neutral[50],
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  title: {
    ...typo.headingMd,
    color: semantic.textPrimary,
  },
  content: {
    paddingHorizontal: spacing.base,
    paddingBottom: spacing.base,
  },
  divider: {
    height: 1,
    backgroundColor: semantic.borderSubtle,
    marginBottom: spacing.md,
  },
  ingredientsText: {
    ...typo.bodyMd,
    color: semantic.textSecondary,
    lineHeight: 22,
  },
  unavailableText: {
    ...typo.bodyMd,
    color: semantic.textTertiary,
    fontStyle: 'italic',
    textAlign: 'center',
    paddingVertical: spacing.sm,
  },
});

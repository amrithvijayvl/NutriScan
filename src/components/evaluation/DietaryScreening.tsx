/**
 * NutriScan — DietaryScreening Component
 *
 * Displays dietary suitability flags (Vegetarian, Vegan, Gluten-Free)
 * and declared allergens with a clear safety disclaimer.
 */
import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import type { DietaryFinding } from '../../engine/types';
import { colors, semantic } from '../../theme/colors';
import { typography } from '../../theme/typography';
import { spacing, borderRadius, elevation } from '../../theme/spacing';

interface DietaryScreeningProps {
  findings: readonly DietaryFinding[];
  allergens: readonly string[];
}

export function DietaryScreening({
  findings,
  allergens,
}: DietaryScreeningProps): React.JSX.Element {
  const getCategoryLabel = (category: string) => {
    switch (category) {
      case 'vegetarian': return 'Vegetarian';
      case 'vegan': return 'Vegan';
      case 'glutenFree': return 'Gluten-Free';
      case 'dairyFree': return 'Dairy-Free';
      case 'nutFree': return 'Nut-Free';
      default: return category.charAt(0).toUpperCase() + category.slice(1);
    }
  };

  const getStatusBadge = (status: DietaryFinding['result']) => {
    switch (status) {
      case 'MATCH':
        return {
          bg: colors.success.light,
          text: colors.success.dark,
          icon: 'checkmark-circle' as const,
          label: 'Suitable',
        };
      case 'MISMATCH':
        return {
          bg: colors.error.light,
          text: colors.error.dark,
          icon: 'close-circle' as const,
          label: 'Not Suitable',
        };
      case 'ALERT':
        return {
          bg: colors.warning.light,
          text: colors.warning.dark,
          icon: 'warning' as const,
          label: 'Check Label',
        };
      default:
        return {
          bg: colors.neutral[150],
          text: colors.neutral[600],
          icon: 'help-circle' as const,
          label: 'Unknown',
        };
    }
  };

  return (
    <View style={styles.card}>
      <View style={styles.header}>
        <Ionicons name="leaf-outline" size={18} color={semantic.brandPrimary} />
        <Text style={styles.title}>Dietary Screening & Allergens</Text>
      </View>

      {/* Declared Allergens Section */}
      {allergens.length > 0 && (
        <View style={styles.allergensSection}>
          <Text style={styles.sectionSubtitle}>DECLARED ALLERGENS</Text>
          <View style={styles.allergenTags}>
            {allergens.map((allergen, idx) => (
              <View key={`${allergen}-${idx}`} style={styles.allergenTag}>
                <Ionicons name="alert" size={12} color={colors.error.dark} />
                <Text style={styles.allergenText}>{allergen}</Text>
              </View>
            ))}
          </View>
        </View>
      )}

      {/* Dietary Suitability Grid */}
      <View style={styles.dietaryGrid}>
        {findings.map((f, idx) => {
          const badge = getStatusBadge(f.result);
          return (
            <View key={`${f.category}-${idx}`} style={styles.dietaryRow}>
              <View style={styles.dietaryLeft}>
                <Ionicons name={badge.icon} size={18} color={badge.text} style={styles.icon} />
                <View>
                  <Text style={styles.dietaryLabel}>{getCategoryLabel(f.category)}</Text>
                  <Text style={styles.dietaryExplanation} numberOfLines={2}>
                    {f.explanation}
                  </Text>
                </View>
              </View>

              <View style={[styles.statusBadge, { backgroundColor: badge.bg }]}>
                <Text style={[styles.statusText, { color: badge.text }]}>
                  {badge.label}
                </Text>
              </View>
            </View>
          );
        })}
      </View>

      <Text style={styles.disclaimer}>
        Screening is based on algorithmic text analysis of manufacturer declarations. Always verify physical packaging for medical-grade allergy safety.
      </Text>
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: semantic.surfaceRaised,
    borderRadius: borderRadius.lg,
    padding: spacing.base,
    borderWidth: 1,
    borderColor: semantic.border,
    marginBottom: spacing.base,
    ...elevation.sm,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    marginBottom: spacing.md,
  },
  title: {
    ...typography.bodyMd,
    fontWeight: '700',
    color: semantic.textPrimary,
  },
  allergensSection: {
    marginBottom: spacing.md,
    backgroundColor: '#FEF2F2',
    padding: spacing.sm,
    borderRadius: borderRadius.md,
    borderWidth: 1,
    borderColor: '#FECACA',
  },
  sectionSubtitle: {
    ...typography.caption,
    fontSize: 10,
    fontWeight: '700',
    color: colors.error.dark,
    letterSpacing: 0.5,
    marginBottom: spacing.xs,
  },
  allergenTags: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
  },
  allergenTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.neutral[0],
    paddingHorizontal: spacing.sm,
    paddingVertical: 3,
    borderRadius: borderRadius.sm,
    borderWidth: 1,
    borderColor: '#FCA5A5',
  },
  allergenText: {
    ...typography.caption,
    fontWeight: '700',
    color: colors.error.dark,
  },
  dietaryGrid: {
    gap: spacing.sm,
  },
  dietaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: spacing.xs,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: semantic.borderSubtle,
  },
  dietaryLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    paddingRight: spacing.sm,
  },
  icon: {
    marginRight: spacing.xs,
  },
  dietaryLabel: {
    ...typography.bodySm,
    fontWeight: '600',
    color: semantic.textPrimary,
  },
  dietaryExplanation: {
    ...typography.caption,
    color: semantic.textSecondary,
    fontSize: 11,
    marginTop: 1,
  },
  statusBadge: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 3,
    borderRadius: borderRadius.sm,
  },
  statusText: {
    ...typography.caption,
    fontWeight: '700',
    fontSize: 11,
  },
  disclaimer: {
    ...typography.caption,
    fontSize: 10,
    color: semantic.textTertiary,
    marginTop: spacing.md,
    lineHeight: 14,
  },
});

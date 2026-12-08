/**
 * NutriScan — IngredientInsights Component
 *
 * Displays findings from ingredient rules:
 * - Sugar and sweetening syrup alerts (with positional weighting)
 * - Refined grains vs whole grain signals
 * - Healthy ingredients (nuts, seeds, legumes)
 * - Severe warnings (partially hydrogenated oils)
 */
import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import type { RuleContribution, AdditiveFinding } from '../../engine/types';
import { colors, semantic } from '../../theme/colors';
import { typography } from '../../theme/typography';
import { spacing, borderRadius, elevation } from '../../theme/spacing';

interface IngredientInsightsProps {
  contributions: readonly RuleContribution[];
  ingredientsAvailable: boolean;
  additiveFindings?: readonly AdditiveFinding[];
}

export function IngredientInsights({
  contributions,
  ingredientsAvailable,
  additiveFindings = [],
}: IngredientInsightsProps): React.JSX.Element {
  if (!ingredientsAvailable) {
    return (
      <View style={styles.card}>
        <View style={styles.header}>
          <Ionicons name="list-outline" size={18} color={semantic.brandPrimary} />
          <Text style={styles.title}>Ingredient & Additive Analysis</Text>
        </View>
        <Text style={styles.missingNotice}>
          Ingredients list is unavailable for this product. Ingredient-based screening rules could not be evaluated.
        </Text>
      </View>
    );
  }

  const ingredientRules = contributions.filter((c) => c.category === 'ingredient');

  if (ingredientRules.length === 0 && additiveFindings.length === 0) {
    return (
      <View style={styles.card}>
        <View style={styles.header}>
          <Ionicons name="list-outline" size={18} color={semantic.brandPrimary} />
          <Text style={styles.title}>Ingredient & Additive Analysis</Text>
        </View>
        <Text style={styles.emptyNotice}>
          No specific ingredient triggers (added sugars, refined grains, or severe additives) detected.
        </Text>
      </View>
    );
  }

  return (
    <View style={styles.card}>
      <View style={styles.header}>
        <Ionicons name="list-outline" size={18} color={semantic.brandPrimary} />
        <Text style={styles.title}>Ingredient & Additive Analysis</Text>
      </View>

      <View style={styles.list}>
        {ingredientRules.map((rule, idx) => {
          const isNegative = rule.scoreImpact < 0;
          const isPho = rule.ruleId === 'ING_PHO';

          const badgeBg = isPho
            ? colors.error.light
            : isNegative
            ? colors.warning.light
            : colors.success.light;

          const badgeText = isPho
            ? colors.error.dark
            : isNegative
            ? colors.warning.dark
            : colors.success.dark;

          const iconName = isPho
            ? 'alert-circle'
            : isNegative
            ? 'warning-outline'
            : 'sparkles-outline';

          return (
            <View key={`${rule.ruleId}-${idx}`} style={styles.row}>
              <View style={[styles.iconBox, { backgroundColor: badgeBg }]}>
                <Ionicons name={iconName} size={16} color={badgeText} />
              </View>

              <View style={styles.content}>
                <Text style={styles.explanation}>{rule.explanation}</Text>
                <Text style={styles.meta}>
                  {rule.ruleId} • Observed: &quot;{rule.observedValue}&quot;
                </Text>
              </View>

              {rule.scoreImpact !== 0 && (
                <View style={[styles.impactPill, { backgroundColor: badgeBg }]}>
                  <Text style={[styles.impactText, { color: badgeText }]}>
                    {rule.scoreImpact > 0 ? `+${rule.scoreImpact}` : rule.scoreImpact} pts
                  </Text>
                </View>
              )}
            </View>
          );
        })}
      </View>

      {/* Additive Findings Section */}
      {additiveFindings.length > 0 && (
        <View style={styles.additivesSection}>
          <Text style={styles.additivesSubtitle}>IDENTIFIED ADDITIVES ({additiveFindings.length})</Text>
          <View style={styles.additivesList}>
            {additiveFindings.map((add, idx) => (
              <View key={`${add.name}-${idx}`} style={styles.additiveCard}>
                <View style={styles.additiveTop}>
                  <View style={styles.additiveNameRow}>
                    <Text style={styles.additiveName}>{add.name}</Text>
                    {add.code && <Text style={styles.additiveCode}>({add.code})</Text>}
                  </View>
                  <View style={styles.classBadge}>
                    <Text style={styles.classBadgeText}>{add.functionalClass.toUpperCase()}</Text>
                  </View>
                </View>
                <Text style={styles.additiveDesc}>{add.description}</Text>
                <Text style={styles.additiveEvidence}>Evidence: {add.evidenceClassification}</Text>
              </View>
            ))}
          </View>
        </View>
      )}
    </View>
  );
}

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
  missingNotice: {
    ...typography.bodySm,
    color: semantic.textSecondary,
    fontStyle: 'italic',
  },
  emptyNotice: {
    ...typography.bodySm,
    color: semantic.textSecondary,
  },
  list: {
    gap: spacing.sm,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    paddingVertical: spacing.xs,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: semantic.borderSubtle,
  },
  iconBox: {
    width: 28,
    height: 28,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: spacing.sm,
  },
  content: {
    flex: 1,
    paddingRight: spacing.xs,
  },
  explanation: {
    ...typography.bodySm,
    color: semantic.textPrimary,
    lineHeight: 18,
  },
  meta: {
    ...typography.caption,
    fontSize: 10,
    color: semantic.textTertiary,
    marginTop: 2,
  },
  impactPill: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: borderRadius.xs,
    alignSelf: 'flex-start',
  },
  impactText: {
    ...typography.caption,
    fontSize: 10,
    fontWeight: '700',
  },
  additivesSection: {
    marginTop: spacing.md,
    paddingTop: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: semantic.borderSubtle,
  },
  additivesSubtitle: {
    ...typography.caption,
    fontSize: 10,
    fontWeight: '700',
    color: semantic.textSecondary,
    letterSpacing: 0.5,
    marginBottom: spacing.xs,
  },
  additivesList: {
    gap: spacing.xs,
  },
  additiveCard: {
    backgroundColor: colors.neutral[50],
    padding: spacing.sm,
    borderRadius: borderRadius.sm,
    borderWidth: 1,
    borderColor: semantic.borderSubtle,
  },
  additiveTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 2,
  },
  additiveNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  additiveName: {
    ...typography.bodySm,
    fontWeight: '700',
    color: semantic.textPrimary,
  },
  additiveCode: {
    ...typography.caption,
    color: semantic.textSecondary,
    fontWeight: '600',
  },
  classBadge: {
    backgroundColor: colors.neutral[200],
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: borderRadius.xs,
  },
  classBadgeText: {
    ...typography.caption,
    fontSize: 9,
    fontWeight: '800',
    color: colors.neutral[700],
  },
  additiveDesc: {
    ...typography.caption,
    color: semantic.textSecondary,
    fontSize: 11,
    lineHeight: 15,
  },
  additiveEvidence: {
    ...typography.caption,
    fontSize: 10,
    color: semantic.textTertiary,
    marginTop: 2,
  },
});

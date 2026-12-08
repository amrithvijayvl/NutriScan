/**
 * NutriScan — NutrientAssessmentCard Component
 *
 * Detailed card showing per-nutrient rule evaluations, observed values,
 * thresholds, units, and score impacts.
 */
import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import type { RuleContribution } from '../../engine/types';
import { colors, semantic } from '../../theme/colors';
import { typography } from '../../theme/typography';
import { spacing, borderRadius, elevation } from '../../theme/spacing';

interface NutrientAssessmentCardProps {
  contributions: readonly RuleContribution[];
}

export function NutrientAssessmentCard({
  contributions,
}: NutrientAssessmentCardProps): React.JSX.Element {
  const nutritionRules = contributions.filter((c) => c.category === 'nutrition');

  const getStatusColor = (rule: RuleContribution) => {
    if (!rule.contributedToScore && rule.suppressionReason === 'nutrition_value_missing') {
      return { text: colors.neutral[400], bg: colors.neutral[100], icon: 'help-circle-outline' as const };
    }
    if (rule.scoreImpact > 0) {
      return { text: colors.success.dark, bg: colors.success.light, icon: 'checkmark-circle-outline' as const };
    }
    if (rule.scoreImpact < -5) {
      return { text: colors.error.dark, bg: colors.error.light, icon: 'alert-circle-outline' as const };
    }
    if (rule.scoreImpact < 0) {
      return { text: colors.warning.dark, bg: colors.warning.light, icon: 'remove-circle-outline' as const };
    }
    return { text: colors.success.dark, bg: colors.success.light, icon: 'checkmark-outline' as const };
  };

  return (
    <View style={styles.card}>
      <View style={styles.header}>
        <Ionicons name="nutrition-outline" size={18} color={semantic.brandPrimary} />
        <Text style={styles.title}>Nutrient Rule Assessment</Text>
      </View>

      <View style={styles.grid}>
        {nutritionRules.map((rule, idx) => {
          const status = getStatusColor(rule);
          const isMissing = rule.suppressionReason === 'nutrition_value_missing';

          return (
            <View key={`${rule.ruleId}-${idx}`} style={styles.itemRow}>
              <View style={styles.itemLeft}>
                <View style={[styles.iconBox, { backgroundColor: status.bg }]}>
                  <Ionicons name={status.icon} size={16} color={status.text} />
                </View>
                <View style={styles.textContainer}>
                  <Text style={styles.fieldLabel}>
                    {rule.triggeringField.charAt(0).toUpperCase() + rule.triggeringField.slice(1)}
                  </Text>
                  <Text style={styles.explanationText} numberOfLines={2}>
                    {rule.explanation}
                  </Text>
                </View>
              </View>

              <View style={styles.itemRight}>
                <Text style={styles.valueText}>
                  {rule.observedValue !== null && rule.observedValue !== undefined
                    ? `${rule.observedValue} ${rule.unit.split('/')[0]}`
                    : 'Not declared'}
                </Text>
                <View
                  style={[
                    styles.impactBadge,
                    {
                      backgroundColor: isMissing
                        ? colors.neutral[100]
                        : rule.scoreImpact < 0
                        ? colors.error.light
                        : rule.scoreImpact > 0
                        ? colors.success.light
                        : colors.neutral[100],
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.impactText,
                      {
                        color: isMissing
                          ? colors.neutral[500]
                          : rule.scoreImpact < 0
                          ? colors.error.dark
                          : rule.scoreImpact > 0
                          ? colors.success.dark
                          : colors.neutral[600],
                      },
                    ]}
                  >
                    {isMissing
                      ? 'N/A'
                      : rule.scoreImpact > 0
                      ? `+${rule.scoreImpact} pts`
                      : rule.scoreImpact < 0
                      ? `${rule.scoreImpact} pts`
                      : '0 pts'}
                  </Text>
                </View>
              </View>
            </View>
          );
        })}
      </View>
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
  grid: {
    gap: spacing.sm,
  },
  itemRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: spacing.xs,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: semantic.borderSubtle,
  },
  itemLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    paddingRight: spacing.sm,
  },
  iconBox: {
    width: 28,
    height: 28,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: spacing.xs,
  },
  textContainer: {
    flex: 1,
  },
  fieldLabel: {
    ...typography.bodySm,
    fontWeight: '600',
    color: semantic.textPrimary,
  },
  explanationText: {
    ...typography.caption,
    color: semantic.textSecondary,
    fontSize: 11,
    marginTop: 1,
  },
  itemRight: {
    alignItems: 'flex-end',
  },
  valueText: {
    ...typography.bodySm,
    fontWeight: '600',
    color: semantic.textPrimary,
    fontSize: 12,
  },
  impactBadge: {
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: borderRadius.xs,
    marginTop: 2,
  },
  impactText: {
    ...typography.caption,
    fontSize: 10,
    fontWeight: '700',
  },
});

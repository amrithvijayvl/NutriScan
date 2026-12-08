/**
 * NutriScan — WhyThisScore Component
 *
 * Provides a clear, transparent, explainable ledger breakdown
 * showing how the 0–100 score was derived from positive and negative rules.
 */
import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import type { RuleContribution } from '../../engine/types';
import { colors, semantic } from '../../theme/colors';
import { typography } from '../../theme/typography';
import { spacing, borderRadius, elevation } from '../../theme/spacing';

interface WhyThisScoreProps {
  score: number | null;
  activeContributions: readonly RuleContribution[];
  rawNegativeSum: number;
  cappedNegativeContribution: number;
  rawPositiveSum: number;
  cappedPositiveContribution: number;
}

export function WhyThisScore({
  score,
  activeContributions,
  rawNegativeSum,
  cappedNegativeContribution,
  rawPositiveSum,
  cappedPositiveContribution,
}: WhyThisScoreProps): React.JSX.Element | null {
  const [isExpanded, setIsExpanded] = useState(false);

  if (score === null) return null;

  const negativeRules = activeContributions.filter((c) => c.scoreImpact < 0);
  const positiveRules = activeContributions.filter((c) => c.scoreImpact > 0);

  const isNegCapped = rawNegativeSum < cappedNegativeContribution;
  const isPosCapped = rawPositiveSum > cappedPositiveContribution;

  return (
    <View style={styles.container}>
      <TouchableOpacity
        style={styles.header}
        onPress={() => setIsExpanded((prev) => !prev)}
        activeOpacity={0.7}
      >
        <View style={styles.titleRow}>
          <Ionicons name="receipt-outline" size={18} color={semantic.brandPrimary} />
          <Text style={styles.title}>Score Derivation & Ledger</Text>
        </View>
        <Ionicons
          name={isExpanded ? 'chevron-up' : 'chevron-down'}
          size={20}
          color={semantic.textTertiary}
        />
      </TouchableOpacity>

      {/* Summary Math Breakdown */}
      <View style={styles.formulaBar}>
        <View style={styles.formulaItem}>
          <Text style={styles.formulaLabel}>Baseline</Text>
          <Text style={styles.formulaValue}>100</Text>
        </View>
        <Text style={styles.operator}>−</Text>
        <View style={styles.formulaItem}>
          <Text style={styles.formulaLabel}>Deductions</Text>
          <Text style={[styles.formulaValue, { color: colors.error.main }]}>
            {Math.abs(cappedNegativeContribution)}
          </Text>
          {isNegCapped && (
            <Text style={styles.cappedSubtext}>(capped from {Math.abs(rawNegativeSum)})</Text>
          )}
        </View>
        <Text style={styles.operator}>+</Text>
        <View style={styles.formulaItem}>
          <Text style={styles.formulaLabel}>Bonuses</Text>
          <Text style={[styles.formulaValue, { color: colors.success.main }]}>
            {cappedPositiveContribution}
          </Text>
          {isPosCapped && (
            <Text style={styles.cappedSubtext}>(capped from {rawPositiveSum})</Text>
          )}
        </View>
        <Text style={styles.operator}>=</Text>
        <View style={styles.formulaItem}>
          <Text style={styles.formulaLabel}>Final</Text>
          <Text style={[styles.formulaValue, { fontWeight: '800' }]}>{Math.round(score)}</Text>
        </View>
      </View>

      {/* Detailed Contributions List */}
      {isExpanded && (
        <View style={styles.detailsContainer}>
          {negativeRules.length > 0 && (
            <View style={styles.section}>
              <Text style={styles.sectionHeader}>DEDUCTIONS ({negativeRules.length})</Text>
              {negativeRules.map((rule, idx) => (
                <View key={`${rule.ruleId}-${idx}`} style={styles.ruleRow}>
                  <View style={styles.ruleLeft}>
                    <Text style={styles.ruleText}>{rule.explanation}</Text>
                    <Text style={styles.ruleRef}>
                      {rule.ruleId} • Ref: {rule.evidenceRef}
                    </Text>
                  </View>
                  <View style={[styles.badge, styles.penaltyBadge]}>
                    <Text style={styles.penaltyText}>{rule.scoreImpact} pts</Text>
                  </View>
                </View>
              ))}
            </View>
          )}

          {positiveRules.length > 0 && (
            <View style={styles.section}>
              <Text style={styles.sectionHeader}>BONUSES ({positiveRules.length})</Text>
              {positiveRules.map((rule, idx) => (
                <View key={`${rule.ruleId}-${idx}`} style={styles.ruleRow}>
                  <View style={styles.ruleLeft}>
                    <Text style={styles.ruleText}>{rule.explanation}</Text>
                    <Text style={styles.ruleRef}>
                      {rule.ruleId} • Ref: {rule.evidenceRef}
                    </Text>
                  </View>
                  <View style={[styles.badge, styles.bonusBadge]}>
                    <Text style={styles.bonusText}>+{rule.scoreImpact} pts</Text>
                  </View>
                </View>
              ))}
            </View>
          )}

          {activeContributions.length === 0 && (
            <Text style={styles.emptyText}>No active positive or negative rule triggers applied.</Text>
          )}
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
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
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  title: {
    ...typography.bodyMd,
    fontWeight: '700',
    color: semantic.textPrimary,
  },
  formulaBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.neutral[50],
    padding: spacing.sm,
    borderRadius: borderRadius.md,
    marginTop: spacing.md,
    borderWidth: 1,
    borderColor: semantic.borderSubtle,
  },
  formulaItem: {
    alignItems: 'center',
  },
  formulaLabel: {
    ...typography.caption,
    fontSize: 10,
    color: semantic.textTertiary,
    textTransform: 'uppercase',
  },
  formulaValue: {
    ...typography.bodyMd,
    fontWeight: '700',
    color: semantic.textPrimary,
  },
  operator: {
    ...typography.bodyMd,
    color: semantic.textTertiary,
    fontWeight: '600',
  },
  cappedSubtext: {
    fontSize: 9,
    color: colors.warning.dark,
    marginTop: 1,
  },
  detailsContainer: {
    marginTop: spacing.md,
    paddingTop: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: semantic.borderSubtle,
  },
  section: {
    marginBottom: spacing.md,
  },
  sectionHeader: {
    ...typography.caption,
    fontWeight: '700',
    color: semantic.textTertiary,
    letterSpacing: 0.5,
    marginBottom: spacing.xs,
  },
  ruleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    paddingVertical: spacing.xs,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: semantic.borderSubtle,
  },
  ruleLeft: {
    flex: 1,
    paddingRight: spacing.sm,
  },
  ruleText: {
    ...typography.bodySm,
    color: semantic.textPrimary,
    lineHeight: 18,
  },
  ruleRef: {
    ...typography.caption,
    fontSize: 10,
    color: semantic.textTertiary,
    marginTop: 2,
  },
  badge: {
    paddingHorizontal: spacing.xs,
    paddingVertical: 2,
    borderRadius: borderRadius.xs,
  },
  penaltyBadge: {
    backgroundColor: colors.error.light,
  },
  penaltyText: {
    ...typography.caption,
    color: colors.error.dark,
    fontWeight: '700',
  },
  bonusBadge: {
    backgroundColor: colors.success.light,
  },
  bonusText: {
    ...typography.caption,
    color: colors.success.dark,
    fontWeight: '700',
  },
  emptyText: {
    ...typography.bodySm,
    color: semantic.textSecondary,
    fontStyle: 'italic',
  },
});

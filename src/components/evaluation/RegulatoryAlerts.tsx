/**
 * NutriScan — RegulatoryAlerts Component
 *
 * Displays regulatory alerts (jurisdiction, status, authority, last verified date).
 * Strictly kept separate from the nutrition scoring system.
 */
import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import type { RegulatoryAlert } from '../../engine/types';
import { colors, semantic } from '../../theme/colors';
import { typography } from '../../theme/typography';
import { spacing, borderRadius, elevation } from '../../theme/spacing';

interface RegulatoryAlertsProps {
  alerts: readonly RegulatoryAlert[];
}

export function RegulatoryAlerts({
  alerts,
}: RegulatoryAlertsProps): React.JSX.Element | null {
  if (alerts.length === 0) return null;

  return (
    <View style={styles.card}>
      <View style={styles.header}>
        <Ionicons name="shield-half-outline" size={18} color={colors.error.main} />
        <Text style={styles.title}>Jurisdictional Regulatory Notices</Text>
      </View>

      <Text style={styles.disclaimer}>
        Regulatory notices are legal and jurisdictional determinations, reported separately from the nutritional screening score.
      </Text>

      <View style={styles.alertList}>
        {alerts.map((alert, idx) => (
          <View key={`${alert.ruleId}-${idx}`} style={styles.alertItem}>
            <View style={styles.alertTop}>
              <View style={styles.statusBadge}>
                <Ionicons name="alert-circle" size={14} color={colors.error.dark} />
                <Text style={styles.statusText}>{alert.regulatoryStatus}</Text>
              </View>
              <Text style={styles.jurisdictionText}>{alert.jurisdiction}</Text>
            </View>

            <Text style={styles.explanation}>{alert.explanation}</Text>

            <View style={styles.metaGrid}>
              <View style={styles.metaRow}>
                <Text style={styles.metaLabel}>Authority:</Text>
                <Text style={styles.metaValue}>{alert.authoritativeSource}</Text>
              </View>
              <View style={styles.metaRow}>
                <Text style={styles.metaLabel}>Compliance Date:</Text>
                <Text style={styles.metaValue}>{alert.complianceDate}</Text>
              </View>
              <View style={styles.metaRow}>
                <Text style={styles.metaLabel}>Last Verified:</Text>
                <Text style={styles.metaValue}>{alert.lastVerifiedDate}</Text>
              </View>
            </View>
          </View>
        ))}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#FEF2F2',
    borderRadius: borderRadius.lg,
    padding: spacing.base,
    borderWidth: 1,
    borderColor: '#FECACA',
    marginBottom: spacing.base,
    ...elevation.sm,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    marginBottom: spacing.xs,
  },
  title: {
    ...typography.bodyMd,
    fontWeight: '700',
    color: colors.error.dark,
  },
  disclaimer: {
    ...typography.caption,
    color: colors.error.dark,
    fontSize: 11,
    marginBottom: spacing.md,
    lineHeight: 16,
  },
  alertList: {
    gap: spacing.md,
  },
  alertItem: {
    backgroundColor: colors.neutral[0],
    padding: spacing.sm,
    borderRadius: borderRadius.md,
    borderWidth: 1,
    borderColor: '#FCA5A5',
  },
  alertTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.xs,
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#FEE2E2',
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
    borderRadius: borderRadius.xs,
  },
  statusText: {
    ...typography.caption,
    fontSize: 11,
    fontWeight: '700',
    color: colors.error.dark,
  },
  jurisdictionText: {
    ...typography.caption,
    fontWeight: '600',
    color: semantic.textSecondary,
    fontSize: 11,
  },
  explanation: {
    ...typography.bodySm,
    color: semantic.textPrimary,
    lineHeight: 18,
    marginBottom: spacing.sm,
  },
  metaGrid: {
    backgroundColor: colors.neutral[50],
    padding: spacing.xs,
    borderRadius: borderRadius.sm,
    gap: 2,
  },
  metaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  metaLabel: {
    ...typography.caption,
    fontSize: 10,
    color: semantic.textTertiary,
  },
  metaValue: {
    ...typography.caption,
    fontSize: 10,
    fontWeight: '600',
    color: semantic.textSecondary,
  },
});

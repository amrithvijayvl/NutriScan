/**
 * NutriScan — DataQualityBanner Component
 *
 * Displays confidence status and explicit data quality notices
 * (e.g. missing core nutrients, impossible nutrient values, data staleness).
 */
import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import type { DataQualityResult } from '../../engine/types';
import { colors, semantic } from '../../theme/colors';
import { typography } from '../../theme/typography';
import { spacing, borderRadius } from '../../theme/spacing';

interface DataQualityBannerProps {
  dataQuality: DataQualityResult;
}

export function DataQualityBanner({
  dataQuality,
}: DataQualityBannerProps): React.JSX.Element | null {
  const { confidence, issues } = dataQuality;

  if (confidence === 'HIGH' && issues.length === 0) {
    return null;
  }

  const isInvalid = confidence === 'INVALID';
  const isLow = confidence === 'LOW';

  const badgeColor = isInvalid
    ? colors.error.main
    : isLow
    ? colors.warning.main
    : colors.info.main;

  const bgColor = isInvalid
    ? colors.error.light
    : isLow
    ? colors.warning.light
    : colors.info.light;

  const iconName = isInvalid
    ? 'alert-circle'
    : isLow
    ? 'warning-outline'
    : 'information-circle-outline';

  return (
    <View style={[styles.container, { backgroundColor: bgColor, borderColor: badgeColor }]}>
      <View style={styles.headerRow}>
        <Ionicons name={iconName} size={20} color={badgeColor} style={styles.icon} />
        <Text style={[styles.title, { color: badgeColor }]}>
          {isInvalid
            ? 'Data Integrity Alert — Score Suspended'
            : `Data Quality: ${confidence} Confidence`}
        </Text>
      </View>

      {issues.map((issue, idx) => (
        <View key={`${issue.flag}-${idx}`} style={styles.issueRow}>
          <Text style={styles.bullet}>•</Text>
          <Text style={styles.issueDetail}>{issue.detail}</Text>
        </View>
      ))}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    padding: spacing.md,
    borderRadius: borderRadius.md,
    borderWidth: 1,
    marginVertical: spacing.sm,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.xs,
  },
  icon: {
    marginRight: spacing.xs,
  },
  title: {
    ...typography.bodySm,
    fontWeight: '700',
  },
  issueRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginTop: 2,
  },
  bullet: {
    ...typography.bodySm,
    color: semantic.textSecondary,
    marginRight: 6,
  },
  issueDetail: {
    ...typography.bodySm,
    color: semantic.textPrimary,
    flex: 1,
    lineHeight: 18,
  },
});

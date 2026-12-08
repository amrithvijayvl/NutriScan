/**
 * NutriScan — OCR Confidence Indicator Component
 *
 * Shows the accuracy and confidence of extracted packaging text,
 * warning the user if manual review/correction is recommended.
 */
import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../../theme/colors';
import { fontFamily, fontSize } from '../../theme/typography';
import { spacing, borderRadius } from '../../theme/spacing';
import type { OCRConfidenceLevel } from '../../services/ocr/types';

interface OCRConfidenceIndicatorProps {
  readonly confidence: number; // 0 - 100
  readonly level: OCRConfidenceLevel;
  readonly uncertainWordsCount?: number;
  readonly showWarningBanner?: boolean;
}

export function OCRConfidenceIndicator({
  confidence,
  level,
  uncertainWordsCount = 0,
  showWarningBanner = true,
}: OCRConfidenceIndicatorProps): React.JSX.Element {
  let statusColor: string = colors.success.dark;
  let statusBg: string = colors.success.light;
  let statusBorder: string = '#86EFAC';
  let label = 'High Confidence';
  let iconName: keyof typeof Ionicons.glyphMap = 'checkmark-circle';

  if (level === 'medium') {
    statusColor = colors.warning.dark;
    statusBg = colors.warning.light;
    statusBorder = '#FDE68A';
    label = 'Medium Confidence';
    iconName = 'alert-circle';
  } else if (level === 'low') {
    statusColor = colors.error.dark;
    statusBg = colors.error.light;
    statusBorder = '#FECACA';
    label = 'Low Confidence';
    iconName = 'warning';
  }

  const isLowConfidence = level === 'low' || confidence < 60;

  return (
    <View style={styles.container} testID="ocr-confidence-indicator">
      <View style={[styles.headerRow, { backgroundColor: statusBg, borderColor: statusBorder }]}>
        <View style={styles.titleGroup}>
          <Ionicons name={iconName} size={18} color={statusColor} />
          <Text style={[styles.statusLabel, { color: statusColor }]}>{label}</Text>
          <Text style={styles.confidencePercent}>{`(${confidence}%)`}</Text>
        </View>

        {uncertainWordsCount > 0 && (
          <View style={styles.uncertainBadge}>
            <Text style={styles.uncertainText}>{uncertainWordsCount} uncertain</Text>
          </View>
        )}
      </View>

      {/* Visual meter bar */}
      <View style={styles.track}>
        <View
          style={[
            styles.fill,
            {
              width: `${Math.max(5, Math.min(100, confidence))}%`,
              backgroundColor: statusColor,
            },
          ]}
        />
      </View>

      {/* Low confidence warning banner */}
      {showWarningBanner && isLowConfidence && (
        <View style={styles.warningBanner} testID="ocr-low-confidence-warning">
          <Ionicons name="information-circle" size={18} color={colors.warning.main} />
          <Text style={styles.warningText}>
            Low OCR Confidence: Please check the scanned text carefully for errors, typos, or missing ingredients before confirming.
          </Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginVertical: spacing.sm,
    gap: spacing.xs,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: borderRadius.md,
    borderWidth: 1,
  },
  titleGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  statusLabel: {
    fontFamily: fontFamily.semiBold,
    fontSize: fontSize.sm,
  },
  confidencePercent: {
    fontFamily: fontFamily.medium,
    fontSize: fontSize.xs,
    color: colors.neutral[600],
  },
  uncertainBadge: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
    backgroundColor: '#FEF3C7',
    borderRadius: borderRadius.full,
    borderWidth: 1,
    borderColor: '#FDE68A',
  },
  uncertainText: {
    fontFamily: fontFamily.medium,
    fontSize: 11,
    color: '#92400E',
  },
  track: {
    height: 4,
    backgroundColor: colors.neutral[200],
    borderRadius: borderRadius.full,
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
    borderRadius: borderRadius.full,
  },
  warningBanner: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.xs,
    backgroundColor: colors.warning.light,
    padding: spacing.sm,
    borderRadius: borderRadius.md,
    borderWidth: 1,
    borderColor: '#FDE68A',
  },
  warningText: {
    flex: 1,
    fontFamily: fontFamily.regular,
    fontSize: fontSize.xs,
    color: colors.warning.dark,
    lineHeight: 18,
  },
});

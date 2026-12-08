/**
 * NutriScan Design System — DataConfidenceIndicator
 *
 * Displays validated data quality confidence level (HIGH, MEDIUM, LOW, INVALID).
 */
import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import type { DataConfidence } from '../../engine/types';
import { colors } from '../../theme/colors';
import { typography as typo } from '../../theme/typography';
import { borderRadius } from '../../theme/spacing';

interface DataConfidenceIndicatorProps {
  confidence: DataConfidence;
  compact?: boolean;
}

export function DataConfidenceIndicator({
  confidence,
  compact = false,
}: DataConfidenceIndicatorProps): React.JSX.Element {
  const isHigh = confidence === 'HIGH';
  const isMedium = confidence === 'MEDIUM';

  const badgeBg = isHigh
    ? colors.success.light
    : isMedium
    ? colors.info.light
    : colors.warning.light;

  const badgeColor = isHigh
    ? colors.success.dark
    : isMedium
    ? colors.info.dark
    : colors.warning.dark;

  const label = isHigh
    ? 'High Data Confidence'
    : isMedium
    ? 'Medium Data Confidence'
    : 'Limited Data Confidence';

  if (compact) {
    return (
      <View style={[styles.compactBadge, { backgroundColor: badgeBg }]}>
        <Ionicons
          name={isHigh ? 'shield-checkmark' : 'shield-outline'}
          size={11}
          color={badgeColor}
        />
        <Text style={[styles.compactText, { color: badgeColor }]}>
          {confidence}
        </Text>
      </View>
    );
  }

  return (
    <View style={styles.row}>
      <Ionicons
        name={isHigh ? 'shield-checkmark' : 'shield-outline'}
        size={13}
        color={badgeColor}
      />
      <Text style={[styles.text, { color: badgeColor }]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  text: {
    ...typo.caption,
    fontSize: 11,
    fontFamily: 'Inter_500Medium',
  },
  compactBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: borderRadius.full,
  },
  compactText: {
    ...typo.caption,
    fontSize: 10,
    fontFamily: 'Inter_600SemiBold',
  },
});


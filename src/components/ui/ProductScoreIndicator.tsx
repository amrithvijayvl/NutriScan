/**
 * NutriScan Design System — ProductScoreIndicator
 *
 * Compact, visual score indicator displaying General Score (0–100),
 * score category color band, and confidence badge.
 */
import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import type { ScoreBandConfig, DataConfidence } from '../../engine/types';
import { colors, semantic } from '../../theme/colors';
import { typography as typo } from '../../theme/typography';
import { borderRadius } from '../../theme/spacing';

interface ProductScoreIndicatorProps {
  score: number | null | undefined;
  scoreBand: ScoreBandConfig | null | undefined;
  confidence?: DataConfidence;
  size?: 'sm' | 'md' | 'lg';
  showConfidence?: boolean;
}

export function ProductScoreIndicator({
  score,
  scoreBand,
  confidence,
  size = 'md',
  showConfidence = true,
}: ProductScoreIndicatorProps): React.JSX.Element {
  const isSm = size === 'sm';
  const isLg = size === 'lg';

  const bandColor = scoreBand?.colorHex ?? colors.neutral[500];
  const bandBg =
    scoreBand?.key === 'high'
      ? '#ECFDF5'
      : scoreBand?.key === 'moderate'
      ? '#FFFBEB'
      : scoreBand?.key === 'lower'
      ? '#FFF7ED'
      : scoreBand?.key === 'low'
      ? '#FEF2F2'
      : colors.neutral[100];

  const bandBorder =
    scoreBand?.key === 'high'
      ? '#10B981'
      : scoreBand?.key === 'moderate'
      ? '#F59E0B'
      : scoreBand?.key === 'lower'
      ? '#EA580C'
      : scoreBand?.key === 'low'
      ? '#EF4444'
      : colors.neutral[300];

  const gaugeDimension = isSm ? 54 : isLg ? 82 : 72;
  const gaugeBorderWidth = isSm ? 3 : 4;
  const scoreFontSize = isSm ? 18 : isLg ? 30 : 26;
  const scoreLineHeight = isSm ? 22 : isLg ? 34 : 30;

  return (
    <View style={styles.container}>
      {/* Circular Gauge */}
      <View
        style={[
          styles.gaugeCircle,
          {
            width: gaugeDimension,
            height: gaugeDimension,
            borderRadius: gaugeDimension / 2,
            borderWidth: gaugeBorderWidth,
            borderColor: bandBorder,
            backgroundColor: bandBg,
          },
        ]}
      >
        <Text style={[styles.scoreValue, { fontSize: scoreFontSize, lineHeight: scoreLineHeight, color: bandColor }]}>
          {score === null || score === undefined ? '—' : Math.round(score)}
        </Text>
        <Text style={styles.outOfLabel}>/100</Text>
      </View>

      {/* Info Column */}
      <View style={styles.infoColumn}>
        <Text style={styles.caption}>NUTRISCAN GENERAL SCORE</Text>
        <View style={[styles.bandPill, { backgroundColor: bandBg }]}>
          <View style={[styles.bandDot, { backgroundColor: bandColor }]} />
          <Text style={[styles.bandLabel, { color: bandColor }]}>
            {scoreBand?.label ?? 'Score Unavailable'}
          </Text>
        </View>

        {showConfidence && confidence && (
          <View style={styles.confidenceRow}>
            <Ionicons
              name={confidence === 'HIGH' ? 'shield-checkmark' : 'shield-outline'}
              size={12}
              color={confidence === 'HIGH' ? colors.success.dark : colors.neutral[500]}
            />
            <Text style={styles.confidenceText}>
              {confidence === 'HIGH'
                ? 'High Data Confidence'
                : confidence === 'MEDIUM'
                ? 'Medium Data Confidence'
                : 'Limited Data Confidence'}
            </Text>
          </View>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  gaugeCircle: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  scoreValue: {
    ...typo.displayMd,
    fontFamily: 'Inter_700Bold',
  },
  outOfLabel: {
    ...typo.caption,
    color: semantic.textTertiary,
    fontSize: 9,
    marginTop: -2,
  },
  infoColumn: {
    flex: 1,
    gap: 3,
  },
  caption: {
    ...typo.caption,
    fontSize: 10,
    letterSpacing: 0.8,
    color: semantic.textSecondary,
    fontFamily: 'Inter_600SemiBold',
  },
  bandPill: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 5,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: borderRadius.full,
  },
  bandDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  bandLabel: {
    ...typo.caption,
    fontSize: 12,
    fontFamily: 'Inter_600SemiBold',
  },
  confidenceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 1,
  },
  confidenceText: {
    ...typo.caption,
    fontSize: 11,
    color: semantic.textTertiary,
  },
});

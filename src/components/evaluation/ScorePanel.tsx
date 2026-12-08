/**
 * NutriScan — ScorePanel Component
 *
 * Hero presentation of the General Score (0–100), Score Band,
 * Data Confidence, and Capping Status.
 */
import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import type { ScoreBandConfig, DataConfidence } from '../../engine/types';
import { colors, semantic } from '../../theme/colors';
import { typography } from '../../theme/typography';
import { spacing, borderRadius, elevation } from '../../theme/spacing';

interface ScorePanelProps {
  score: number | null;
  scoreBand: ScoreBandConfig | null;
  confidence: DataConfidence;
  rawNegativeSum: number;
  cappedNegativeContribution: number;
  rawPositiveSum: number;
  cappedPositiveContribution: number;
}

export function ScorePanel({
  score,
  scoreBand,
  confidence,
  rawNegativeSum,
  cappedNegativeContribution,
  rawPositiveSum,
  cappedPositiveContribution,
}: ScorePanelProps): React.JSX.Element {
  // Score band color palette
  const getBandColors = (band: ScoreBandConfig | null) => {
    switch (band?.key) {
      case 'high':
        return {
          bg: '#ECFDF5',
          border: '#A7F3D0',
          text: '#065F46',
          accent: '#10B981',
          label: band.label,
        };
      case 'moderate':
        return {
          bg: '#FFFBEB',
          border: '#FDE68A',
          text: '#92400E',
          accent: '#F59E0B',
          label: band.label,
        };
      case 'lower':
        return {
          bg: '#FFF7ED',
          border: '#FED7AA',
          text: '#9A3412',
          accent: '#EA580C',
          label: band.label,
        };
      case 'low':
        return {
          bg: '#FEF2F2',
          border: '#FECACA',
          text: '#991B1B',
          accent: '#EF4444',
          label: band.label,
        };
      default:
        return {
          bg: colors.neutral[100],
          border: colors.neutral[200],
          text: colors.neutral[600],
          accent: colors.neutral[400],
          label: 'Score Unavailable',
        };
    }
  };

  const bandTheme = getBandColors(scoreBand);
  const isCappedNeg = rawNegativeSum < cappedNegativeContribution;
  const isCappedPos = rawPositiveSum > cappedPositiveContribution;

  return (
    <View style={styles.card}>
      <View style={styles.topRow}>
        <View>
          <Text style={styles.headerLabel}>NUTRISCAN SCREENING SCORE</Text>
          <Text style={styles.formulaHint}>Deterministic rule-engine evaluation</Text>
        </View>

        <View
          style={[
            styles.confidencePill,
            {
              backgroundColor:
                confidence === 'HIGH'
                  ? colors.success.light
                  : confidence === 'MEDIUM'
                  ? colors.info.light
                  : colors.warning.light,
            },
          ]}
        >
          <Text
            style={[
              styles.confidenceText,
              {
                color:
                  confidence === 'HIGH'
                    ? colors.success.dark
                    : confidence === 'MEDIUM'
                    ? colors.info.dark
                    : colors.warning.dark,
              },
            ]}
          >
            {confidence} DATA
          </Text>
        </View>
      </View>

      {/* Main Score Hero Section */}
      <View style={styles.scoreHeroRow}>
        <View style={[styles.scoreCircle, { borderColor: bandTheme.accent }]}>
          <Text style={[styles.scoreValue, { color: bandTheme.text }]}>
            {score !== null ? Math.round(score) : '—'}
          </Text>
          <Text style={styles.scoreScale}>/ 100</Text>
        </View>

        <View style={styles.scoreDetails}>
          <View
            style={[
              styles.bandBadge,
              { backgroundColor: bandTheme.bg, borderColor: bandTheme.border },
            ]}
          >
            <View style={[styles.bandDot, { backgroundColor: bandTheme.accent }]} />
            <Text style={[styles.bandText, { color: bandTheme.text }]}>
              {bandTheme.label}
            </Text>
          </View>

          {/* Capping status tags */}
          <View style={styles.cappingContainer}>
            {isCappedNeg && (
              <View style={styles.capRow}>
                <Ionicons name="shield-checkmark" size={13} color={colors.neutral[500]} />
                <Text style={styles.capText}>Negative cap active (-60 max)</Text>
              </View>
            )}
            {isCappedPos && (
              <View style={styles.capRow}>
                <Ionicons name="shield-checkmark" size={13} color={colors.neutral[500]} />
                <Text style={styles.capText}>Positive cap active (+15 max)</Text>
              </View>
            )}
            {!isCappedNeg && !isCappedPos && (
              <Text style={styles.neutralStatus}>
                Net: {cappedNegativeContribution} negative / +{cappedPositiveContribution} positive
              </Text>
            )}
          </View>
        </View>
      </View>

      {/* Linear Visual Progress Track */}
      {score !== null && (
        <View style={styles.meterContainer}>
          <View style={styles.meterTrack}>
            <View
              style={[
                styles.meterFill,
                { width: `${Math.min(100, Math.max(0, score))}%`, backgroundColor: bandTheme.accent },
              ]}
            />
          </View>
          <View style={styles.meterLabels}>
            <Text style={styles.meterLabelText}>0 (Low)</Text>
            <Text style={styles.meterLabelText}>50</Text>
            <Text style={styles.meterLabelText}>100 (Optimal)</Text>
          </View>
        </View>
      )}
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
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: spacing.md,
  },
  headerLabel: {
    ...typography.labelSm,
    color: semantic.textSecondary,
    letterSpacing: 0.8,
  },
  formulaHint: {
    ...typography.caption,
    color: semantic.textTertiary,
    marginTop: 2,
  },
  confidencePill: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 3,
    borderRadius: borderRadius.full,
  },
  confidenceText: {
    ...typography.caption,
    fontWeight: '700',
    fontSize: 10,
    letterSpacing: 0.5,
  },
  scoreHeroRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  scoreCircle: {
    width: 84,
    height: 84,
    borderRadius: 42,
    borderWidth: 4,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: colors.neutral[50],
    marginRight: spacing.base,
  },
  scoreValue: {
    ...typography.displayMd,
    fontSize: 32,
    lineHeight: 34,
    fontWeight: '800',
  },
  scoreScale: {
    ...typography.caption,
    color: semantic.textTertiary,
    fontSize: 10,
    marginTop: -2,
  },
  scoreDetails: {
    flex: 1,
  },
  bandBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: borderRadius.sm,
    borderWidth: 1,
    marginBottom: spacing.xs,
  },
  bandDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: 6,
  },
  bandText: {
    ...typography.bodySm,
    fontWeight: '700',
  },
  cappingContainer: {
    marginTop: spacing.xs,
  },
  capRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 2,
  },
  capText: {
    ...typography.caption,
    color: semantic.textSecondary,
    fontSize: 11,
  },
  neutralStatus: {
    ...typography.caption,
    color: semantic.textSecondary,
    fontSize: 11,
  },
  meterContainer: {
    marginTop: spacing.xs,
  },
  meterTrack: {
    height: 8,
    backgroundColor: colors.neutral[150],
    borderRadius: 4,
    overflow: 'hidden',
  },
  meterFill: {
    height: '100%',
    borderRadius: 4,
  },
  meterLabels: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 4,
  },
  meterLabelText: {
    ...typography.caption,
    fontSize: 10,
    color: semantic.textTertiary,
  },
});

/**
 * NutriScan — ScoreBadges Component
 *
 * Displays Nutri-Score, NOVA group, and Eco-Score badges
 * in a horizontal row. Only renders badges for which the
 * API provided actual data — never invents scores.
 */
import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { typography as typo } from '../../theme/typography';
import { spacing, borderRadius } from '../../theme/spacing';
import type { NutriScoreGrade, NovaGroup, EcoScoreGrade } from '../../services/openFoodFacts';

interface ScoreBadgesProps {
  nutriScoreGrade?: NutriScoreGrade;
  novaGroup?: NovaGroup;
  ecoScoreGrade?: EcoScoreGrade;
}

// ── Nutri-Score Colors ─────────────────────────────────────────
const NUTRI_SCORE_COLORS: Record<NutriScoreGrade, { bg: string; text: string }> = {
  a: { bg: '#21872320', text: '#218723' },
  b: { bg: '#85BB2F20', text: '#6A9A24' },
  c: { bg: '#FECB0220', text: '#C59D00' },
  d: { bg: '#EF821220', text: '#D06F0E' },
  e: { bg: '#E6300120', text: '#C42900' },
};

const NUTRI_SCORE_LABELS: Record<NutriScoreGrade, string> = {
  a: 'Excellent',
  b: 'Good',
  c: 'Moderate',
  d: 'Poor',
  e: 'Bad',
};

// ── NOVA Group Colors ──────────────────────────────────────────
const NOVA_COLORS: Record<NovaGroup, { bg: string; text: string }> = {
  1: { bg: '#21872320', text: '#218723' },
  2: { bg: '#FECB0220', text: '#C59D00' },
  3: { bg: '#EF821220', text: '#D06F0E' },
  4: { bg: '#E6300120', text: '#C42900' },
};

const NOVA_LABELS: Record<NovaGroup, string> = {
  1: 'Unprocessed',
  2: 'Processed culinary',
  3: 'Processed',
  4: 'Ultra-processed',
};

// ── Eco-Score Colors ───────────────────────────────────────────
const ECO_SCORE_COLORS: Record<EcoScoreGrade, { bg: string; text: string }> = {
  a: { bg: '#21872320', text: '#218723' },
  b: { bg: '#85BB2F20', text: '#6A9A24' },
  c: { bg: '#FECB0220', text: '#C59D00' },
  d: { bg: '#EF821220', text: '#D06F0E' },
  e: { bg: '#E6300120', text: '#C42900' },
};

export function ScoreBadges({
  nutriScoreGrade,
  novaGroup,
  ecoScoreGrade,
}: ScoreBadgesProps): React.JSX.Element | null {
  const hasAnyScore = nutriScoreGrade || novaGroup || ecoScoreGrade;

  if (!hasAnyScore) return null;

  return (
    <View style={styles.container}>
      {nutriScoreGrade && (
        <View
          style={[
            styles.badge,
            { backgroundColor: NUTRI_SCORE_COLORS[nutriScoreGrade].bg },
          ]}
          accessibilityLabel={`Nutri-Score ${nutriScoreGrade.toUpperCase()}: ${NUTRI_SCORE_LABELS[nutriScoreGrade]}`}
        >
          <Ionicons name="nutrition-outline" size={16} color={NUTRI_SCORE_COLORS[nutriScoreGrade].text} />
          <View style={styles.badgeContent}>
            <Text style={[styles.badgeLabel, { color: NUTRI_SCORE_COLORS[nutriScoreGrade].text }]}>
              Nutri-Score
            </Text>
            <Text style={[styles.badgeGrade, { color: NUTRI_SCORE_COLORS[nutriScoreGrade].text }]}>
              {nutriScoreGrade.toUpperCase()}
            </Text>
          </View>
        </View>
      )}

      {novaGroup && (
        <View
          style={[
            styles.badge,
            { backgroundColor: NOVA_COLORS[novaGroup].bg },
          ]}
          accessibilityLabel={`NOVA Group ${novaGroup}: ${NOVA_LABELS[novaGroup]}`}
        >
          <Ionicons name="flask-outline" size={16} color={NOVA_COLORS[novaGroup].text} />
          <View style={styles.badgeContent}>
            <Text style={[styles.badgeLabel, { color: NOVA_COLORS[novaGroup].text }]}>
              NOVA
            </Text>
            <Text style={[styles.badgeGrade, { color: NOVA_COLORS[novaGroup].text }]}>
              {novaGroup}
            </Text>
          </View>
        </View>
      )}

      {ecoScoreGrade && (
        <View
          style={[
            styles.badge,
            { backgroundColor: ECO_SCORE_COLORS[ecoScoreGrade].bg },
          ]}
          accessibilityLabel={`Eco-Score ${ecoScoreGrade.toUpperCase()}`}
        >
          <Ionicons name="leaf-outline" size={16} color={ECO_SCORE_COLORS[ecoScoreGrade].text} />
          <View style={styles.badgeContent}>
            <Text style={[styles.badgeLabel, { color: ECO_SCORE_COLORS[ecoScoreGrade].text }]}>
              Eco-Score
            </Text>
            <Text style={[styles.badgeGrade, { color: ECO_SCORE_COLORS[ecoScoreGrade].text }]}>
              {ecoScoreGrade.toUpperCase()}
            </Text>
          </View>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
    justifyContent: 'center',
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: borderRadius.md,
    minWidth: 100,
  },
  badgeContent: {
    alignItems: 'flex-start',
  },
  badgeLabel: {
    ...typo.labelSm,
    letterSpacing: 0.3,
  },
  badgeGrade: {
    ...typo.headingSm,
    letterSpacing: 0.5,
  },
});

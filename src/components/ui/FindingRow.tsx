/**
 * NutriScan Design System — FindingRow
 *
 * Visually distinguishable positive and negative finding row
 * based on actual Rule Engine evaluation results.
 */
import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, semantic } from '../../theme/colors';
import { typography as typo } from '../../theme/typography';
import { spacing, borderRadius } from '../../theme/spacing';

interface FindingRowProps {
  positive?: boolean;
  explanation: string;
  category?: string;
}

export function FindingRow({
  positive = true,
  explanation,
}: FindingRowProps): React.JSX.Element {
  const iconColor = positive ? colors.success.dark : colors.warning.dark;
  const iconName: keyof typeof Ionicons.glyphMap = positive
    ? 'checkmark-circle'
    : 'alert-circle';

  return (
    <View style={styles.card}>
      <Ionicons name={iconName} size={16} color={iconColor} style={styles.icon} />
      <Text style={styles.text} numberOfLines={2}>
        {explanation}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.sm,
    backgroundColor: colors.neutral[50],
    padding: spacing.sm,
    borderRadius: borderRadius.md,
    borderWidth: 1,
    borderColor: colors.neutral[150],
  },
  icon: {
    marginTop: 1,
  },
  text: {
    ...typo.bodySm,
    color: semantic.textPrimary,
    lineHeight: 18,
    flex: 1,
  },
});


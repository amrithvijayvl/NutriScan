/**
 * NutriScan — StatusBadge Component
 *
 * Small inline badge for displaying barcode format labels
 * and status indicators.
 */
import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { colors } from '../../theme/colors';
import { typography as typo } from '../../theme/typography';
import { spacing, borderRadius } from '../../theme/spacing';

type BadgeVariant = 'info' | 'success' | 'warning' | 'error' | 'neutral';

interface StatusBadgeProps {
  label: string;
  variant?: BadgeVariant;
}

export function StatusBadge({
  label,
  variant = 'info',
}: StatusBadgeProps): React.JSX.Element {
  const variantStyle = badgeVariants[variant];

  return (
    <View
      style={[styles.container, { backgroundColor: variantStyle.bg }]}
      accessibilityRole="text"
    >
      <Text style={[styles.label, { color: variantStyle.text }]}>
        {label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignSelf: 'flex-start',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: borderRadius.sm,
  },
  label: {
    ...typo.labelSm,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
});

const badgeVariants: Record<BadgeVariant, { bg: string; text: string }> = {
  info: { bg: colors.primary[50], text: colors.primary[700] },
  success: { bg: colors.success.light, text: colors.success.dark },
  warning: { bg: colors.warning.light, text: colors.warning.dark },
  error: { bg: colors.error.light, text: colors.error.dark },
  neutral: { bg: colors.neutral[100], text: colors.neutral[600] },
};

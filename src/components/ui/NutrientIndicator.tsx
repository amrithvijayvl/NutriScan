/**
 * NutriScan Design System — NutrientIndicator
 *
 * Full nutrient indicator row combining icon, name, formatted value,
 * horizontal level bar, benchmark scale label, and rule-based status label.
 */
import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { NutrientLevelBar } from './NutrientLevelBar';
import { colors, semantic } from '../../theme/colors';
import { typography as typo } from '../../theme/typography';
import { spacing, borderRadius } from '../../theme/spacing';

interface NutrientIndicatorProps {
  label: string;
  icon: keyof typeof Ionicons.glyphMap;
  value: number | null | undefined;
  unit: string;
  scaleMax: number;
  scaleLabel: string;
  statusLabel: string;
  statusColor: string;
  statusBackground: string;
}

export function NutrientIndicator({
  label,
  icon,
  value,
  unit,
  scaleMax,
  scaleLabel,
  statusLabel,
  statusColor,
  statusBackground,
}: NutrientIndicatorProps): React.JSX.Element {
  const isAvailable = value !== null && value !== undefined && !Number.isNaN(value);

  const formattedValue = isAvailable
    ? `${Number.isInteger(value) ? value : value.toFixed(1)} ${unit}`
    : 'Data unavailable';

  return (
    <View style={styles.row}>
      {/* Icon badge */}
      <View style={[styles.iconContainer, { backgroundColor: statusBackground }]}>
        <Ionicons name={icon} size={16} color={statusColor} />
      </View>

      {/* Main content */}
      <View style={styles.body}>
        <View style={styles.topLine}>
          <Text style={styles.nameText}>{label}</Text>
          <Text style={[styles.valueText, !isAvailable && styles.unavailableText]}>
            {formattedValue}
          </Text>
        </View>

        {/* Level bar */}
        <NutrientLevelBar
          value={value}
          scaleMax={scaleMax}
          color={statusColor}
          height={6}
        />

        {/* Bottom scale & status */}
        <View style={styles.bottomLine}>
          <Text style={styles.scaleText}>{scaleLabel}</Text>
          <View style={[styles.statusPill, { backgroundColor: statusBackground }]}>
            <Text style={[styles.statusText, { color: statusColor }]}>{statusLabel}</Text>
          </View>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.sm,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.neutral[150],
  },
  iconContainer: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  body: {
    flex: 1,
    gap: 4,
  },
  topLine: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'baseline',
  },
  nameText: {
    ...typo.labelMd,
    color: semantic.textPrimary,
  },
  valueText: {
    ...typo.bodySm,
    fontFamily: 'Inter_600SemiBold',
    color: semantic.textPrimary,
  },
  unavailableText: {
    color: semantic.textTertiary,
    fontFamily: 'Inter_400Regular',
    fontStyle: 'italic',
  },
  bottomLine: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  scaleText: {
    ...typo.caption,
    color: semantic.textTertiary,
    fontSize: 10,
  },
  statusPill: {
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: borderRadius.xs,
  },
  statusText: {
    ...typo.caption,
    fontFamily: 'Inter_600SemiBold',
    fontSize: 10,
  },
});


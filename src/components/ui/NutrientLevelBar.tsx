/**
 * NutriScan Design System — NutrientLevelBar
 *
 * Horizontal visual indicator using clearly defined, meaningful scales.
 * Missing values are displayed as unavailable (never arbitrary or zero).
 */
import React from 'react';
import { View, StyleSheet } from 'react-native';
import { colors } from '../../theme/colors';

interface NutrientLevelBarProps {
  value: number | null | undefined;
  scaleMax: number;
  color: string;
  height?: number;
}

export function NutrientLevelBar({
  value,
  scaleMax,
  color,
  height = 6,
}: NutrientLevelBarProps): React.JSX.Element {
  const isAvailable = value !== null && value !== undefined && !Number.isNaN(value);
  const percentage = isAvailable
    ? Math.min(100, Math.max(3, (value / (scaleMax > 0 ? scaleMax : 1)) * 100))
    : 0;

  return (
    <View style={[styles.track, { height, borderRadius: height / 2 }]}>
      {isAvailable ? (
        <View
          style={[
            styles.fill,
            {
              width: `${percentage}%`,
              backgroundColor: color,
              borderRadius: height / 2,
            },
          ]}
        />
      ) : (
        <View style={styles.unavailableFill} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  track: {
    backgroundColor: colors.neutral[150],
    overflow: 'hidden',
    width: '100%',
  },
  fill: {
    height: '100%',
  },
  unavailableFill: {
    height: '100%',
    backgroundColor: colors.neutral[200],
  },
});


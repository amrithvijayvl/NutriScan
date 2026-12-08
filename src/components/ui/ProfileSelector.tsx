/**
 * NutriScan Design System — ProfileSelector
 *
 * Compact horizontal chips for switching session health profiles
 * (General, Diabetes, High Blood Pressure, Cholesterol, Weight Mgmt).
 */
import React from 'react';
import { ScrollView, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import type { HealthProfile } from '../../engine/types';
import { colors } from '../../theme/colors';
import { typography as typo } from '../../theme/typography';
import { spacing, borderRadius } from '../../theme/spacing';

export const HEALTH_PROFILE_OPTIONS: Array<{
  key: HealthProfile;
  label: string;
  icon: keyof typeof Ionicons.glyphMap;
}> = [
  { key: 'general', label: 'General', icon: 'shield-outline' },
  { key: 'diabetes', label: 'Diabetes', icon: 'pulse-outline' },
  { key: 'highBloodPressure', label: 'Blood Pressure', icon: 'heart-outline' },
  { key: 'highCholesterol', label: 'Cholesterol', icon: 'water-outline' },
  { key: 'weightManagement', label: 'Weight Mgmt', icon: 'fitness-outline' },
];

interface ProfileSelectorProps {
  activeProfile: HealthProfile;
  onSelectProfile: (profile: HealthProfile) => void;
}

export function ProfileSelector({
  activeProfile,
  onSelectProfile,
}: ProfileSelectorProps): React.JSX.Element {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.container}
    >
      {HEALTH_PROFILE_OPTIONS.map((opt) => {
        const isSelected = activeProfile === opt.key;
        return (
          <TouchableOpacity
            key={opt.key}
            style={[styles.chip, isSelected && styles.chipSelected]}
            onPress={() => onSelectProfile(opt.key)}
            activeOpacity={0.7}
          >
            <Ionicons
              name={opt.icon}
              size={14}
              color={isSelected ? '#FFFFFF' : colors.neutral[600]}
            />
            <Text style={[styles.chipText, isSelected && styles.chipTextSelected]}>
              {opt.label}
            </Text>
          </TouchableOpacity>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: spacing.xs,
    paddingBottom: spacing.xs,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs + 2,
    borderRadius: borderRadius.full,
    backgroundColor: colors.neutral[100],
    borderWidth: 1,
    borderColor: colors.neutral[200],
  },
  chipSelected: {
    backgroundColor: colors.primary[600],
    borderColor: colors.primary[600],
  },
  chipText: {
    ...typo.labelSm,
    color: colors.neutral[700],
  },
  chipTextSelected: {
    color: '#FFFFFF',
    fontFamily: 'Inter_600SemiBold',
  },
});


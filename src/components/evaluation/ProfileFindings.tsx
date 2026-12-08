/**
 * NutriScan — ProfileFindings Component
 *
 * Manages active session health profile selection and displays
 * profile-specific findings.
 *
 * Strict requirements:
 *  - Session-only selection (resets when session ends)
 *  - Clinical disclaimer: no fake numeric personalized scores
 *  - Clear profile triggers for diabetes, hypertension, cholesterol, weight management
 */
import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import type { HealthProfile, ProfileFinding } from '../../engine/types';
import { colors, semantic } from '../../theme/colors';
import { typography } from '../../theme/typography';
import { spacing, borderRadius, elevation } from '../../theme/spacing';

interface ProfileFindingsProps {
  activeProfile: HealthProfile;
  profileFindings: readonly ProfileFinding[];
  onSelectProfile: (profile: HealthProfile) => void;
  disclaimerReason: string;
}

interface ProfileOption {
  key: HealthProfile;
  label: string;
  icon: keyof typeof Ionicons.glyphMap;
}

const PROFILE_OPTIONS: ProfileOption[] = [
  { key: 'general', label: 'General', icon: 'shield-outline' },
  { key: 'diabetes', label: 'Diabetes', icon: 'pulse-outline' },
  { key: 'highBloodPressure', label: 'Blood Pressure', icon: 'heart-outline' },
  { key: 'highCholesterol', label: 'Cholesterol', icon: 'water-outline' },
  { key: 'weightManagement', label: 'Weight Mgmt', icon: 'fitness-outline' },
];

export function ProfileFindings({
  activeProfile,
  profileFindings,
  onSelectProfile,
  disclaimerReason,
}: ProfileFindingsProps): React.JSX.Element {
  return (
    <View style={styles.card}>
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <Ionicons name="person-circle-outline" size={20} color={semantic.brandPrimary} />
          <Text style={styles.title}>Health Profile Lens</Text>
        </View>
        <View style={styles.sessionPill}>
          <Text style={styles.sessionText}>SESSION ONLY</Text>
        </View>
      </View>

      <Text style={styles.subtitle}>
        Select a profile for temporary contextual screening. This selection is never saved to your device.
      </Text>

      {/* Profile Selector Chips */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.chipsContainer}
      >
        {PROFILE_OPTIONS.map((opt) => {
          const isSelected = activeProfile === opt.key;
          return (
            <TouchableOpacity
              key={opt.key}
              style={[
                styles.chip,
                isSelected && styles.chipSelected,
              ]}
              onPress={() => onSelectProfile(opt.key)}
              activeOpacity={0.7}
            >
              <Ionicons
                name={opt.icon}
                size={14}
                color={isSelected ? semantic.textInverse : semantic.textSecondary}
              />
              <Text
                style={[
                  styles.chipText,
                  isSelected && styles.chipTextSelected,
                ]}
              >
                {opt.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      {/* Active Profile Findings */}
      {activeProfile !== 'general' && (
        <View style={styles.findingsSection}>
          <View style={styles.findingsHeader}>
            <Text style={styles.findingsTitle}>
              Screening Triggers for {PROFILE_OPTIONS.find((o) => o.key === activeProfile)?.label}
            </Text>
            <TouchableOpacity onPress={() => onSelectProfile('general')}>
              <Text style={styles.resetButton}>Reset to General</Text>
            </TouchableOpacity>
          </View>

          {profileFindings.length === 0 ? (
            <View style={styles.cleanBox}>
              <Ionicons name="checkmark-circle" size={18} color={colors.success.main} />
              <Text style={styles.cleanText}>
                No specific concerns detected for this product under the selected profile.
              </Text>
            </View>
          ) : (
            <View style={styles.findingList}>
              {profileFindings.map((finding, idx) => {
                const isHigh = finding.severity === 'high';
                const badgeColor = isHigh ? colors.error.dark : colors.warning.dark;
                const badgeBg = isHigh ? colors.error.light : colors.warning.light;

                return (
                  <View key={`${finding.ruleId}-${idx}`} style={styles.findingItem}>
                    <View style={styles.findingTop}>
                      <View style={[styles.severityBadge, { backgroundColor: badgeBg }]}>
                        <Text style={[styles.severityText, { color: badgeColor }]}>
                          {finding.label}
                        </Text>
                      </View>
                      <Text style={styles.severityLevel}>
                        {finding.severity.toUpperCase()}
                      </Text>
                    </View>
                    <Text style={styles.explanation}>{finding.explanation}</Text>
                    {finding.evidence.length > 0 && (
                      <View style={styles.evidenceBox}>
                        <Text style={styles.evidenceText}>
                          Evidence: {finding.evidence.join(' • ')}
                        </Text>
                      </View>
                    )}
                  </View>
                );
              })}
            </View>
          )}

          {/* Clinical Disclaimer Box */}
          <View style={styles.disclaimerBox}>
            <Ionicons name="information-circle-outline" size={16} color={colors.info.main} />
            <Text style={styles.disclaimerText}>{disclaimerReason}</Text>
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
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.xs,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  title: {
    ...typography.bodyMd,
    fontWeight: '700',
    color: semantic.textPrimary,
  },
  sessionPill: {
    backgroundColor: colors.neutral[150],
    paddingHorizontal: spacing.xs,
    paddingVertical: 2,
    borderRadius: borderRadius.xs,
  },
  sessionText: {
    ...typography.caption,
    fontSize: 9,
    fontWeight: '700',
    color: colors.neutral[600],
    letterSpacing: 0.5,
  },
  subtitle: {
    ...typography.bodySm,
    color: semantic.textSecondary,
    marginBottom: spacing.sm,
    fontSize: 12,
  },
  chipsContainer: {
    gap: spacing.xs,
    paddingVertical: spacing.xs,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: borderRadius.full,
    backgroundColor: colors.neutral[100],
    borderWidth: 1,
    borderColor: semantic.border,
  },
  chipSelected: {
    backgroundColor: semantic.brandPrimary,
    borderColor: semantic.brandPrimary,
  },
  chipText: {
    ...typography.caption,
    fontWeight: '600',
    color: semantic.textSecondary,
  },
  chipTextSelected: {
    color: semantic.textInverse,
  },
  findingsSection: {
    marginTop: spacing.md,
    paddingTop: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: semantic.borderSubtle,
  },
  findingsHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  findingsTitle: {
    ...typography.caption,
    fontWeight: '700',
    color: semantic.textSecondary,
    textTransform: 'uppercase',
  },
  resetButton: {
    ...typography.caption,
    color: semantic.brandPrimary,
    fontWeight: '600',
  },
  cleanBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    backgroundColor: colors.success.light,
    padding: spacing.sm,
    borderRadius: borderRadius.md,
  },
  cleanText: {
    ...typography.bodySm,
    color: colors.success.dark,
    flex: 1,
  },
  findingList: {
    gap: spacing.sm,
  },
  findingItem: {
    backgroundColor: colors.neutral[50],
    padding: spacing.sm,
    borderRadius: borderRadius.md,
    borderWidth: 1,
    borderColor: semantic.borderSubtle,
  },
  findingTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  severityBadge: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: borderRadius.xs,
  },
  severityText: {
    ...typography.caption,
    fontSize: 11,
    fontWeight: '700',
  },
  severityLevel: {
    ...typography.caption,
    fontSize: 9,
    fontWeight: '800',
    color: semantic.textTertiary,
  },
  explanation: {
    ...typography.bodySm,
    color: semantic.textPrimary,
    lineHeight: 18,
  },
  evidenceBox: {
    marginTop: 4,
  },
  evidenceText: {
    ...typography.caption,
    color: semantic.textSecondary,
    fontSize: 11,
  },
  disclaimerBox: {
    flexDirection: 'row',
    gap: spacing.xs,
    backgroundColor: colors.info.light,
    padding: spacing.sm,
    borderRadius: borderRadius.md,
    marginTop: spacing.md,
  },
  disclaimerText: {
    ...typography.caption,
    color: colors.info.dark,
    flex: 1,
    lineHeight: 16,
    fontSize: 11,
  },
});

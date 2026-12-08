/**
 * NutriScan Design System — HealthAlertBadge
 *
 * Visual alert badge for high sugar, high sodium, high saturated fat,
 * trans fat, partially hydrogenated oil, and critical regulatory notices.
 * Tapping toggles supporting information on demand.
 */
import React, { useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../../theme/colors';
import { typography as typo } from '../../theme/typography';
import { spacing, borderRadius } from '../../theme/spacing';

interface HealthAlertBadgeProps {
  type?: 'regulatory' | 'nutritional' | 'warning';
  title?: string;
  message: string;
  supportingDetail?: string;
  badgeLabel?: string;
}

export function HealthAlertBadge({
  type = 'warning',
  title,
  message,
  supportingDetail,
  badgeLabel,
}: HealthAlertBadgeProps): React.JSX.Element {
  const [expanded, setExpanded] = useState(false);

  const isRegulatory = type === 'regulatory';
  const iconColor = isRegulatory ? colors.error.dark : colors.warning.dark;
  const iconName: keyof typeof Ionicons.glyphMap = isRegulatory
    ? 'shield-half-outline'
    : 'alert-circle-outline';

  return (
    <TouchableOpacity
      activeOpacity={supportingDetail ? 0.75 : 1}
      onPress={() => {
        if (supportingDetail) setExpanded((v) => !v);
      }}
      style={styles.container}
    >
      <View style={styles.topRow}>
        <Ionicons name={iconName} size={16} color={iconColor} style={styles.icon} />
        <View style={styles.content}>
          {title ? <Text style={styles.title}>{title}</Text> : null}
          <Text style={styles.message}>
            {badgeLabel ? <Text style={styles.badgeLabel}>[{badgeLabel}] </Text> : null}
            {message}
          </Text>
        </View>
        {supportingDetail ? (
          <Ionicons
            name={expanded ? 'chevron-up-outline' : 'chevron-down-outline'}
            size={14}
            color={colors.error.dark}
          />
        ) : null}
      </View>

      {expanded && supportingDetail ? (
        <View style={styles.detailBox}>
          <Text style={styles.detailText}>{supportingDetail}</Text>
        </View>
      ) : null}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingVertical: 3,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.xs,
  },
  icon: {
    marginTop: 2,
  },
  content: {
    flex: 1,
  },
  title: {
    ...typo.caption,
    fontFamily: 'Inter_700Bold',
    color: colors.error.dark,
    fontSize: 11,
    marginBottom: 1,
  },
  message: {
    ...typo.caption,
    color: colors.error.dark,
    lineHeight: 17,
    fontSize: 12,
  },
  badgeLabel: {
    fontFamily: 'Inter_700Bold',
  },
  detailBox: {
    marginTop: 4,
    marginLeft: 20,
    backgroundColor: '#FEE2E2',
    padding: spacing.xs,
    borderRadius: borderRadius.xs,
  },
  detailText: {
    ...typo.caption,
    fontSize: 11,
    color: colors.error.dark,
    lineHeight: 15,
  },
});


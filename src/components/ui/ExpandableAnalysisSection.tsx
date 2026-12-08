/**
 * NutriScan Design System — ExpandableAnalysisSection
 *
 * Section container with clear heading, icon, and expandable/collapsible toggle.
 */
import React, { useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, semantic } from '../../theme/colors';
import { typography as typo } from '../../theme/typography';
import { spacing, borderRadius, elevation } from '../../theme/spacing';

interface ExpandableAnalysisSectionProps {
  title: string;
  subtitle?: string;
  icon?: keyof typeof Ionicons.glyphMap;
  children: React.ReactNode;
  defaultExpanded?: boolean;
}

export function ExpandableAnalysisSection({
  title,
  subtitle,
  icon,
  children,
  defaultExpanded = false,
}: ExpandableAnalysisSectionProps): React.JSX.Element {
  const [expanded, setExpanded] = useState(defaultExpanded);

  return (
    <View style={styles.card}>
      <TouchableOpacity
        style={styles.header}
        onPress={() => setExpanded((v) => !v)}
        activeOpacity={0.7}
      >
        <View style={styles.headerLeft}>
          {icon ? (
            <Ionicons name={icon} size={18} color={colors.primary[600]} style={styles.icon} />
          ) : null}
          <View>
            <Text style={styles.title}>{title}</Text>
            {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
          </View>
        </View>

        <Ionicons
          name={expanded ? 'chevron-up-outline' : 'chevron-down-outline'}
          size={18}
          color={colors.neutral[500]}
        />
      </TouchableOpacity>

      {expanded ? <View style={styles.content}>{children}</View> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: semantic.surfaceRaised,
    borderRadius: borderRadius.lg,
    borderWidth: 1,
    borderColor: colors.neutral[200],
    marginBottom: spacing.base,
    ...elevation.sm,
    overflow: 'hidden',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: spacing.base,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    flex: 1,
  },
  icon: {
    marginRight: 2,
  },
  title: {
    ...typo.headingSm,
    color: semantic.textPrimary,
  },
  subtitle: {
    ...typo.caption,
    color: semantic.textTertiary,
    fontSize: 11,
  },
  content: {
    paddingHorizontal: spacing.base,
    paddingBottom: spacing.base,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.neutral[150],
    paddingTop: spacing.sm,
  },
});


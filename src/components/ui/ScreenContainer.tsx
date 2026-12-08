/**
 * NutriScan — ScreenContainer Component
 *
 * Standard screen wrapper with safe area insets, consistent
 * padding, and background color from the design system.
 */
import React from 'react';
import { View, StyleSheet, type ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { semantic } from '../../theme/colors';
import { spacing } from '../../theme/spacing';

interface ScreenContainerProps {
  children: React.ReactNode;
  /** Additional padding at bottom (default: true) */
  padBottom?: boolean;
  /** Custom background color override */
  backgroundColor?: string;
  /** Additional style */
  style?: ViewStyle;
}

export function ScreenContainer({
  children,
  padBottom = true,
  backgroundColor,
  style,
}: ScreenContainerProps): React.JSX.Element {
  const insets = useSafeAreaInsets();

  return (
    <View
      style={[
        styles.container,
        {
          backgroundColor: backgroundColor ?? semantic.background,
          paddingTop: insets.top,
          paddingBottom: padBottom ? Math.max(insets.bottom, spacing.xl) : 0,
          paddingLeft: Math.max(insets.left, spacing.xl),
          paddingRight: Math.max(insets.right, spacing.xl),
        },
        style,
      ]}
    >
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
});

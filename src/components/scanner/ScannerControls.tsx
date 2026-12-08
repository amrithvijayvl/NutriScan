/**
 * NutriScan — Scanner Controls Component
 *
 * Bottom control bar for the scanner screen.
 * Provides back navigation, flashlight toggle, and manual entry link.
 */
import React from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors } from '../../theme/colors';
import { typography as typo } from '../../theme/typography';
import { spacing } from '../../theme/spacing';

interface ScannerControlsProps {
  onBack: () => void;
  onToggleTorch: () => void;
  onManualEntry: () => void;
  torchEnabled: boolean;
}

export function ScannerControls({
  onBack,
  onToggleTorch,
  onManualEntry,
  torchEnabled,
}: ScannerControlsProps): React.JSX.Element {
  const insets = useSafeAreaInsets();

  return (
    <View
      style={[
        styles.container,
        { paddingBottom: Math.max(insets.bottom, spacing.xl) },
      ]}
    >
      <View style={styles.row}>
        {/* Back button */}
        <Pressable
          onPress={onBack}
          style={({ pressed }) => [styles.controlButton, pressed && styles.pressed]}
          accessibilityRole="button"
          accessibilityLabel="Go back"
        >
          <Ionicons name="arrow-back" size={24} color={colors.neutral[0]} />
        </Pressable>

        {/* Flashlight toggle */}
        <Pressable
          onPress={onToggleTorch}
          style={({ pressed }) => [
            styles.controlButton,
            torchEnabled && styles.controlButtonActive,
            pressed && styles.pressed,
          ]}
          accessibilityRole="button"
          accessibilityLabel={torchEnabled ? 'Turn off flashlight' : 'Turn on flashlight'}
          accessibilityState={{ selected: torchEnabled }}
        >
          <Ionicons
            name={torchEnabled ? 'flash' : 'flash-outline'}
            size={24}
            color={torchEnabled ? colors.primary[400] : colors.neutral[0]}
          />
        </Pressable>

        {/* Manual entry */}
        <Pressable
          onPress={onManualEntry}
          style={({ pressed }) => [styles.controlButton, pressed && styles.pressed]}
          accessibilityRole="button"
          accessibilityLabel="Enter barcode manually"
        >
          <Ionicons name="keypad-outline" size={24} color={colors.neutral[0]} />
        </Pressable>
      </View>

      <Pressable onPress={onManualEntry}>
        <Text style={styles.manualText}>Or enter barcode manually</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    paddingTop: spacing.base,
    alignItems: 'center',
    gap: spacing.md,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing['2xl'],
  },
  controlButton: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: 'rgba(0, 0, 0, 0.4)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  controlButtonActive: {
    backgroundColor: 'rgba(20, 184, 166, 0.25)',
  },
  pressed: {
    opacity: 0.7,
  },
  manualText: {
    ...typo.bodySm,
    color: 'rgba(255, 255, 255, 0.7)',
    textDecorationLine: 'underline',
  },
});

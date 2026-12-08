/**
 * NutriScan — Permission Gate Component
 *
 * Handles all camera permission states:
 *   1. Loading — permissions being checked
 *   2. Not determined — first time, explain + request
 *   3. Denied — explain + request again
 *   4. Permanently denied — explain + open Settings
 *   5. Unavailable — no camera + manual entry option
 *   6. Granted — render children (camera)
 *
 * Never loops permission requests.
 * Always provides a way out (back or manual entry).
 */
import React from 'react';
import {
  View,
  Text,
  ActivityIndicator,
  StyleSheet,
  Linking,
  Platform,
} from 'react-native';
import type { PermissionResponse } from 'expo-camera';
import { Ionicons } from '@expo/vector-icons';
import { Button } from '../ui/Button';
import { colors, semantic } from '../../theme/colors';
import { typography as typo } from '../../theme/typography';
import { spacing } from '../../theme/spacing';

interface PermissionGateProps {
  permission: PermissionResponse | null;
  onRequestPermission: () => Promise<PermissionResponse>;
  onManualEntry?: () => void;
  onBack?: () => void;
  compact?: boolean;
  children: React.ReactNode;
}

export function PermissionGate({
  permission,
  onRequestPermission,
  onManualEntry,
  onBack,
  compact = false,
  children,
}: PermissionGateProps): React.JSX.Element {
  // State 1: Still loading permission status
  if (!permission) {
    return (
      <View style={[styles.container, compact && styles.compactContainer]}>
        <ActivityIndicator size="large" color={semantic.brandPrimary} />
        <Text style={styles.loadingText}>Checking camera access…</Text>
      </View>
    );
  }

  // State 6: Permission granted — render camera
  if (permission.granted) {
    return <>{children}</>;
  }

  // State 4: Permanently denied (canAskAgain === false)
  if (!permission.canAskAgain) {
    return (
      <View style={[styles.container, compact && styles.compactContainer]}>
        <View style={styles.iconContainer}>
          <Ionicons name="settings-outline" size={48} color={colors.neutral[400]} />
        </View>
        <Text style={styles.title}>Camera Access Required</Text>
        <Text style={styles.description}>
          NutriScan needs camera access to scan food product barcodes.
          Please enable camera permission in your device settings.
        </Text>
        <View style={styles.actions}>
          <Button
            title="Open Settings"
            onPress={handleOpenSettings}
            variant="primary"
            icon="settings-outline"
            fullWidth
          />
          {onManualEntry && <Button title="Enter Barcode Manually" onPress={onManualEntry} variant="secondary" icon="keypad-outline" fullWidth />}
          {onBack && <Button title="Go Back" onPress={onBack} variant="ghost" fullWidth />}
        </View>
      </View>
    );
  }

  // State 2 & 3: Not determined / Denied (can still ask)
  return (
    <View style={[styles.container, compact && styles.compactContainer]}>
      <View style={styles.iconContainer}>
        <Ionicons name="camera-outline" size={48} color={semantic.brandPrimary} />
      </View>
      <Text style={styles.title}>Camera Permission</Text>
      <Text style={styles.description}>
        NutriScan uses your camera to scan food product barcodes.
        No images are stored or uploaded — scanning happens entirely on your device.
      </Text>
      <View style={styles.actions}>
        <Button
          title="Grant Camera Access"
          onPress={onRequestPermission}
          variant="primary"
          icon="camera-outline"
          fullWidth
        />
        {onManualEntry && <Button title="Enter Barcode Manually" onPress={onManualEntry} variant="secondary" icon="keypad-outline" fullWidth />}
        {onBack && <Button title="Go Back" onPress={onBack} variant="ghost" fullWidth />}
      </View>
    </View>
  );
}

function handleOpenSettings(): void {
  if (Platform.OS === 'ios') {
    Linking.openURL('app-settings:');
  } else {
    Linking.openSettings();
  }
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: semantic.background,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: spacing['2xl'],
  },
  compactContainer: {
    paddingVertical: spacing.xl,
  },
  iconContainer: {
    width: 88,
    height: 88,
    borderRadius: 44,
    backgroundColor: colors.primary[50],
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.xl,
  },
  title: {
    ...typo.headingLg,
    color: semantic.textPrimary,
    textAlign: 'center',
    marginBottom: spacing.md,
  },
  description: {
    ...typo.bodyLg,
    color: semantic.textSecondary,
    textAlign: 'center',
    lineHeight: 24,
    marginBottom: spacing['2xl'],
  },
  actions: {
    width: '100%',
    gap: spacing.md,
  },
  loadingText: {
    ...typo.bodyMd,
    color: semantic.textSecondary,
    marginTop: spacing.base,
  },
});

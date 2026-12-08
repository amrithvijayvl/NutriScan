/**
 * NutriScan — Barcode Result Screen
 *
 * Displays the captured barcode value and format after a
 * successful scan or manual entry. Does NOT display fake
 * product data, nutrition info, or API responses.
 *
 * Route params are validated at runtime — invalid params
 * show an error state instead of crashing.
 */
import React, { useMemo } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';

import { Button } from '../src/components/ui/Button';
import { StatusBadge } from '../src/components/ui/StatusBadge';
import { colors, semantic } from '../src/theme/colors';
import { typography as typo } from '../src/theme/typography';
import { spacing, borderRadius, elevation } from '../src/theme/spacing';
import { BARCODE_FORMAT_LABELS } from '../src/features/barcode/types/barcode';
import { isValidBarcodeFormat } from '../src/types/navigation';

export default function BarcodeResultScreen(): React.JSX.Element {
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ value?: string; format?: string }>();

  // Validate route parameters at runtime
  const validatedData = useMemo(() => {
    const value = typeof params.value === 'string' ? params.value.trim() : '';
    const format = typeof params.format === 'string' ? params.format : '';

    if (!value || !isValidBarcodeFormat(format)) {
      return null;
    }

    return { value, format, label: BARCODE_FORMAT_LABELS[format] };
  }, [params.value, params.format]);

  const handleScanAnother = () => {
    // Replace current screen with scanner to prevent stacking
    router.replace('/scanner');
  };

  const handleManualEntry = () => {
    router.replace('/manual-entry');
  };

  const handleGoHome = () => {
    // Navigate to home, clearing the stack
    router.replace('/');
  };

  // Error state for invalid/missing params
  if (!validatedData) {
    return (
      <View
        style={[
          styles.container,
          {
            paddingTop: insets.top + spacing['3xl'],
            paddingBottom: Math.max(insets.bottom, spacing['2xl']),
          },
        ]}
      >
        <View style={styles.centerContent}>
          <View style={styles.errorIconContainer}>
            <Ionicons name="alert-circle-outline" size={48} color={colors.error.main} />
          </View>
          <Text style={styles.title}>Something went wrong</Text>
          <Text style={styles.subtitle}>
            The barcode data could not be loaded. Please try scanning again.
          </Text>
          <View style={styles.actions}>
            <Button
              title="Try Again"
              onPress={handleScanAnother}
              variant="primary"
              icon="scan-outline"
              fullWidth
            />
            <Button
              title="Go Home"
              onPress={handleGoHome}
              variant="ghost"
              fullWidth
            />
          </View>
        </View>
      </View>
    );
  }

  return (
    <View
      style={[
        styles.container,
        {
          paddingTop: insets.top + spacing['3xl'],
          paddingBottom: Math.max(insets.bottom, spacing['2xl']),
        },
      ]}
    >
      {/* Success indicator */}
      <View style={styles.centerContent}>
        <View style={styles.successIconContainer}>
          <Ionicons name="checkmark-circle" size={56} color={colors.success.main} />
        </View>

        <Text style={styles.title}>Barcode Captured</Text>
        <Text style={styles.subtitle}>
          The barcode was successfully scanned and validated.
        </Text>

        {/* Barcode card */}
        <View style={styles.barcodeCard}>
          <StatusBadge label={validatedData.label} variant="info" />

          <Text
            style={styles.barcodeValue}
            selectable
            accessibilityLabel={`Barcode number: ${validatedData.value.split('').join(' ')}`}
          >
            {validatedData.value}
          </Text>

          <View style={styles.divider} />

          <View style={styles.infoRow}>
            <Ionicons
              name="information-circle-outline"
              size={16}
              color={colors.neutral[400]}
            />
            <Text style={styles.infoText}>
              Product lookup will be available in a future update.
            </Text>
          </View>
        </View>
      </View>

      {/* Actions */}
      <View style={styles.actions}>
        <Button
          title="Scan Another"
          onPress={handleScanAnother}
          variant="primary"
          icon="scan-outline"
          fullWidth
          testID="result-scan-another"
        />
        <Button
          title="Enter Manually"
          onPress={handleManualEntry}
          variant="secondary"
          icon="keypad-outline"
          fullWidth
        />
        <Button
          title="Back to Home"
          onPress={handleGoHome}
          variant="ghost"
          fullWidth
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: semantic.background,
    paddingHorizontal: spacing.xl,
  },
  centerContent: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },

  // ── Success State ────────────────────────────────────────────
  successIconContainer: {
    width: 88,
    height: 88,
    borderRadius: 44,
    backgroundColor: colors.success.light,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.xl,
  },

  // ── Error State ──────────────────────────────────────────────
  errorIconContainer: {
    width: 88,
    height: 88,
    borderRadius: 44,
    backgroundColor: colors.error.light,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.xl,
  },

  // ── Typography ───────────────────────────────────────────────
  title: {
    ...typo.headingLg,
    color: semantic.textPrimary,
    textAlign: 'center',
    marginBottom: spacing.sm,
  },
  subtitle: {
    ...typo.bodyMd,
    color: semantic.textSecondary,
    textAlign: 'center',
    marginBottom: spacing['2xl'],
    lineHeight: 22,
  },

  // ── Barcode Card ─────────────────────────────────────────────
  barcodeCard: {
    width: '100%',
    backgroundColor: semantic.surfaceRaised,
    borderRadius: borderRadius.lg,
    borderWidth: 1,
    borderColor: semantic.border,
    padding: spacing.xl,
    alignItems: 'center',
    gap: spacing.base,
    ...elevation.md,
  },
  barcodeValue: {
    fontFamily: 'monospace',
    fontSize: 24,
    letterSpacing: 3,
    color: semantic.textPrimary,
    textAlign: 'center',
    paddingVertical: spacing.sm,
  },
  divider: {
    width: '100%',
    height: 1,
    backgroundColor: semantic.borderSubtle,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  infoText: {
    ...typo.bodySm,
    color: semantic.textTertiary,
    flexShrink: 1,
  },

  // ── Actions ──────────────────────────────────────────────────
  actions: {
    gap: spacing.md,
    paddingTop: spacing.xl,
  },
});

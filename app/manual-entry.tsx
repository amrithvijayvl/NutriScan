/**
 * NutriScan — Manual Barcode Entry Screen
 *
 * Allows users to type a barcode number when camera scanning
 * is not possible or preferred. Input is validated through
 * the same pipeline as camera-scanned barcodes.
 */
import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
} from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';

import { Button } from '../src/components/ui/Button';
import { Input } from '../src/components/ui/Input';
import { colors, semantic } from '../src/theme/colors';
import { typography as typo } from '../src/theme/typography';
import { spacing } from '../src/theme/spacing';
import { validateManualBarcode } from '../src/features/barcode/services/barcodeValidator';
import { MAX_BARCODE_LENGTH } from '../src/features/barcode/constants/barcodeFormats';
import { useComparison } from '../src/features/comparison/context/ComparisonContext';

export default function ManualEntryScreen(): React.JSX.Element {
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ target?: string; slot?: string }>();
  const isCompare = params.target === 'compare';
  const slotIndex = params.slot ? parseInt(params.slot, 10) : 0;
  const { addBarcodeToSlot } = useComparison();

  const [barcode, setBarcode] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleChangeText = useCallback((text: string) => {
    // Only allow digits — strip any non-numeric characters
    const cleanText = text.replace(/\D/g, '');
    setBarcode(cleanText);
    // Clear error on new input
    if (error) setError(null);
  }, [error]);

  const handleSubmit = useCallback(() => {
    if (isSubmitting) return;

    setIsSubmitting(true);

    const result = validateManualBarcode(barcode);

    if (!result.valid) {
      setError(result.reason);
      setIsSubmitting(false);
      return;
    }

    if (isCompare) {
      addBarcodeToSlot(slotIndex, result.value);
      router.back();
      setIsSubmitting(false);
      return;
    }

    // Navigate to product screen with validated barcode
    router.push({
      pathname: '/product',
      params: {
        barcode: result.value,
      },
    });

    // Reset after navigation
    setIsSubmitting(false);
  }, [barcode, isSubmitting, isCompare, slotIndex, addBarcodeToSlot]);

  const handleBack = useCallback(() => {
    router.back();
  }, []);

  const canSubmit = barcode.length >= 6 && !isSubmitting;

  return (
    <KeyboardAvoidingView
      style={styles.flex}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView
        contentContainerStyle={[
          styles.container,
          {
            paddingTop: insets.top + spacing.xl,
            paddingBottom: Math.max(insets.bottom, spacing['2xl']),
          },
        ]}
        keyboardShouldPersistTaps="handled"
      >
        {/* Header */}
        <View style={styles.header}>
          <Button
            title="Back"
            onPress={handleBack}
            variant="ghost"
            icon="arrow-back"
          />
        </View>

        {/* Content */}
        <View style={styles.content}>
          <View style={styles.iconContainer}>
            <Ionicons name="keypad" size={32} color={colors.primary[500]} />
          </View>

          <Text style={styles.title}>Enter Barcode</Text>
          <Text style={styles.subtitle}>
            Type the numbers printed below the barcode on the product packaging.
          </Text>

          <View style={styles.inputSection}>
            <Input
              label="Barcode Number"
              value={barcode}
              onChangeText={handleChangeText}
              placeholder="e.g. 5901234123457"
              keyboardType="number-pad"
              error={error}
              maxLength={MAX_BARCODE_LENGTH}
              autoFocus
              accessibilityHint="Enter the numeric barcode from the product"
              testID="manual-entry-input"
            />

            {barcode.length > 0 && !error && (
              <Text style={styles.charCount}>
                {barcode.length} digits entered
              </Text>
            )}
          </View>

          <View style={styles.actions}>
            <Button
              title="Look Up Barcode"
              onPress={handleSubmit}
              variant="primary"
              icon="search-outline"
              fullWidth
              disabled={!canSubmit}
              loading={isSubmitting}
              testID="manual-entry-submit"
            />
          </View>

          {/* Help text */}
          <View style={styles.helpContainer}>
            <View style={styles.helpRow}>
              <Ionicons name="information-circle-outline" size={16} color={colors.neutral[400]} />
              <Text style={styles.helpText}>
                Supported formats: EAN-13, EAN-8, UPC-A, UPC-E
              </Text>
            </View>
          </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
    backgroundColor: semantic.background,
  },
  container: {
    flexGrow: 1,
    paddingHorizontal: spacing.xl,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.xl,
  },
  content: {
    flex: 1,
    alignItems: 'center',
  },
  iconContainer: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: colors.primary[50],
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.xl,
  },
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
  inputSection: {
    width: '100%',
    marginBottom: spacing.xl,
  },
  charCount: {
    ...typo.bodySm,
    color: semantic.textTertiary,
    marginTop: spacing.sm,
    textAlign: 'right',
  },
  actions: {
    width: '100%',
    marginBottom: spacing.xl,
  },
  helpContainer: {
    width: '100%',
    paddingTop: spacing.base,
    borderTopWidth: 1,
    borderTopColor: colors.neutral[150],
  },
  helpRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  helpText: {
    ...typo.bodySm,
    color: semantic.textTertiary,
  },
});

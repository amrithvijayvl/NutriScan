/**
 * NutriScan — Packaging Scan Fallback Component
 *
 * Rendered when product lookup fails or returns insufficient information:
 *  - Displays clear "Product information not found" message
 *  - Two primary buttons: "Scan Ingredients" & "Scan Nutrition Label"
 *  - Supporting options: Retry, Enter Manually, Return to Scanner
 */
import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Button } from '../ui/Button';
import { colors } from '../../theme/colors';
import { fontFamily, fontSize } from '../../theme/typography';
import { spacing, borderRadius } from '../../theme/spacing';

interface PackagingScanFallbackProps {
  readonly barcode: string;
  readonly onScanIngredients: () => void;
  readonly onScanNutrition: () => void;
  readonly onScanBoth?: () => void;
  readonly onManualEntry: () => void;
  readonly onRetry?: () => void;
  readonly onCancel: () => void;
  readonly reasonMessage?: string;
}

export function PackagingScanFallback({
  barcode,
  onScanIngredients,
  onScanNutrition,
  onScanBoth,
  onManualEntry,
  onRetry,
  onCancel,
  reasonMessage,
}: PackagingScanFallbackProps): React.JSX.Element {
  return (
    <View style={styles.container} testID="packaging-scan-fallback">
      <View style={styles.iconContainer}>
        <Ionicons name="scan-circle-outline" size={56} color={colors.primary[600]} />
      </View>

      <Text style={styles.title}>Product Information Not Found</Text>

      <Text style={styles.description}>
        {reasonMessage ??
          "We couldn't find complete information for this product. Scan its packaging to analyse the ingredients and nutritional information."}
      </Text>

      <View style={styles.barcodeChip}>
        <Ionicons name="barcode-outline" size={16} color={colors.neutral[600]} />
        <Text style={styles.barcodeText}>{barcode}</Text>
      </View>

      {/* Primary Packaging Actions */}
      <View style={styles.primaryActionsGroup}>
        <Button
          title="Scan Ingredients"
          onPress={onScanIngredients}
          variant="primary"
          icon="camera-outline"
          fullWidth
          testID="fallback-scan-ingredients"
        />

        <Button
          title="Scan Nutrition Label"
          onPress={onScanNutrition}
          variant="primary"
          icon="nutrition-outline"
          fullWidth
          testID="fallback-scan-nutrition"
        />

        {onScanBoth && (
          <Button
            title="Scan Both Labels"
            onPress={onScanBoth}
            variant="secondary"
            icon="copy-outline"
            fullWidth
            testID="fallback-scan-both"
          />
        )}
      </View>

      {/* Secondary & Recovery Actions */}
      <View style={styles.secondaryActionsGroup}>
        {onRetry && (
          <Button
            title="Retry Product Lookup"
            onPress={onRetry}
            variant="secondary"
            icon="refresh-outline"
            fullWidth
            testID="fallback-retry-lookup"
          />
        )}

        <Button
          title="Enter Details Manually"
          onPress={onManualEntry}
          variant="secondary"
          icon="create-outline"
          fullWidth
          testID="fallback-manual-entry"
        />

        <Button
          title="Cancel"
          onPress={onCancel}
          variant="ghost"
          icon="close-outline"
          fullWidth
          testID="fallback-cancel"
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.xl,
    alignItems: 'center',
    gap: spacing.md,
  },
  iconContainer: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: colors.primary[50],
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.primary[200],
  },
  title: {
    fontFamily: fontFamily.bold,
    fontSize: fontSize.xl,
    color: colors.neutral[900],
    textAlign: 'center',
  },
  description: {
    fontFamily: fontFamily.regular,
    fontSize: fontSize.sm,
    color: colors.neutral[600],
    textAlign: 'center',
    lineHeight: 22,
    maxWidth: 320,
  },
  barcodeChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
    backgroundColor: colors.neutral[100],
    borderRadius: borderRadius.full,
    borderWidth: 1,
    borderColor: colors.neutral[200],
  },
  barcodeText: {
    fontFamily: 'monospace',
    fontSize: fontSize.xs,
    color: colors.neutral[700],
  },
  primaryActionsGroup: {
    width: '100%',
    gap: spacing.sm,
    marginTop: spacing.xs,
  },
  secondaryActionsGroup: {
    width: '100%',
    gap: spacing.xs,
    marginTop: spacing.xs,
  },
});

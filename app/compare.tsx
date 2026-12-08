/**
 * NutriScan — Comparison Setup Screen
 *
 * Allows users to set up a comparison session with up to 3 products.
 *
 * Rules:
 *  - Supports 2 or 3 products (3 is strictly optional).
 *  - Never forces a 3rd scan.
 *  - Comparison button is enabled ONLY when at least 2 distinct products are ready.
 *  - Progress shows "X of 3 products added".
 *  - Retains existing products when another slot fails or is replaced.
 */
import React from 'react';
import { View, Text, StyleSheet, ScrollView } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';

import { Button } from '../src/components/ui/Button';
import { IconButton } from '../src/components/ui/IconButton';
import { ComparisonSlotCard } from '../src/components/comparison/ComparisonSlotCard';
import { useComparison } from '../src/features/comparison/context/ComparisonContext';
import { colors, semantic } from '../src/theme/colors';
import { typography as typo } from '../src/theme/typography';
import { spacing, borderRadius } from '../src/theme/spacing';

export default function CompareSetupScreen(): React.JSX.Element {
  const insets = useSafeAreaInsets();
  const {
    slots,
    readyCount,
    canCompare,
    retrySlot,
    removeSlot,
    clearSession,
  } = useComparison();

  const handleBack = () => {
    router.back();
  };

  const handleScanSlot = (slotIndex: number) => {
    router.push({
      pathname: '/scanner',
      params: { target: 'compare', slot: String(slotIndex) },
    });
  };

  const handleManualEntrySlot = (slotIndex: number) => {
    router.push({
      pathname: '/manual-entry',
      params: { target: 'compare', slot: String(slotIndex) },
    });
  };

  const handleCompare = () => {
    if (canCompare) {
      router.push('/compare-results');
    }
  };

  const compareButtonTitle =
    readyCount === 3
      ? 'Compare 3 Products'
      : readyCount === 2
      ? 'Compare 2 Products'
      : readyCount === 1
      ? 'Compare Products (Add 1 More)'
      : 'Compare Products (Add at least 2)';

  return (
    <View
      style={[
        styles.container,
        {
          paddingTop: insets.top + spacing.base,
          paddingBottom: Math.max(insets.bottom, spacing.xl),
        },
      ]}
    >
      {/* ── Top Bar ───────────────────────────────────────────── */}
      <View style={styles.topBar}>
        <IconButton
          icon="arrow-back"
          onPress={handleBack}
          accessibilityLabel="Go back"
          backgroundColor={colors.neutral[100]}
          color={colors.neutral[700]}
        />
        <Text style={styles.topBarTitle}>Compare Products</Text>
        <Button
          title="Reset"
          onPress={clearSession}
          variant="ghost"
          accessibilityLabel="Clear comparison slots"
        />
      </View>

      <ScrollView
        style={styles.scrollArea}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* ── Progress & Instructions ─────────────────────────── */}
        <View style={styles.headerSection}>
          <Text style={styles.headline}>Select Products to Compare</Text>
          <Text style={styles.subheadline}>
            Scan 2 or 3 products to evaluate nutritional differences side by side.
          </Text>

          {/* Progress pill */}
          <View style={styles.progressRow}>
            <View style={styles.progressPill}>
              <Ionicons
                name={readyCount >= 2 ? 'checkmark-circle' : 'time-outline'}
                size={14}
                color={readyCount >= 2 ? colors.success.dark : colors.neutral[600]}
              />
              <Text
                style={[
                  styles.progressText,
                  readyCount >= 2 ? styles.progressSuccessText : null,
                ]}
              >
                {readyCount} of 3 products added
              </Text>
            </View>
            {readyCount >= 2 && (
              <Text style={styles.readyToCompareText}>Ready to compare</Text>
            )}
          </View>
        </View>

        {/* ── Slots 1, 2, 3 ────────────────────────────────────── */}
        <View style={styles.slotsContainer}>
          {slots.map((slot, index) => (
            <ComparisonSlotCard
              key={slot.id}
              slot={slot}
              onScan={handleScanSlot}
              onManualEntry={handleManualEntrySlot}
              onRetry={retrySlot}
              onRemove={removeSlot}
              isOptional={index === 2}
            />
          ))}
        </View>

        {/* ── Guidance Note ───────────────────────────────────── */}
        <View style={styles.guidanceBox}>
          <Ionicons name="information-circle-outline" size={16} color={colors.neutral[500]} />
          <Text style={styles.guidanceText}>
            Comparing requires at least 2 products. A 3rd product is completely optional. Evaluations use the deterministic NutriScan Rule Engine.
          </Text>
        </View>
      </ScrollView>

      {/* ── Bottom Floating Comparison Button ─────────────────── */}
      <View style={styles.bottomBar}>
        <Button
          title={compareButtonTitle}
          onPress={handleCompare}
          variant="primary"
          icon="git-compare-outline"
          fullWidth
          disabled={!canCompare}
          testID="compare-submit-button"
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: semantic.background,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.sm,
  },
  topBarTitle: {
    ...typo.headingSm,
    color: semantic.textPrimary,
  },
  scrollArea: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing['3xl'],
  },
  headerSection: {
    marginVertical: spacing.md,
  },
  headline: {
    ...typo.headingLg,
    color: semantic.textPrimary,
    marginBottom: spacing.xs,
  },
  subheadline: {
    ...typo.bodyMd,
    color: semantic.textSecondary,
    lineHeight: 20,
    marginBottom: spacing.md,
  },
  progressRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  progressPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.neutral[150],
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
    borderRadius: borderRadius.full,
    gap: 4,
  },
  progressText: {
    ...typo.caption,
    fontWeight: '600',
    color: semantic.textSecondary,
  },
  progressSuccessText: {
    color: colors.success.dark,
  },
  readyToCompareText: {
    ...typo.caption,
    color: colors.success.dark,
    fontWeight: '600',
  },
  slotsContainer: {
    marginVertical: spacing.sm,
  },
  guidanceBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: colors.neutral[100],
    padding: spacing.md,
    borderRadius: borderRadius.md,
    gap: spacing.xs,
    marginTop: spacing.sm,
  },
  guidanceText: {
    ...typo.caption,
    color: semantic.textTertiary,
    flex: 1,
    lineHeight: 16,
  },
  bottomBar: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
    backgroundColor: semantic.background,
    borderTopWidth: 1,
    borderTopColor: colors.neutral[150],
  },
});

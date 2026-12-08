/**
 * NutriScan — Comparison Slot Card Component
 *
 * Displays the state of an individual comparison slot:
 *   - empty: Prompts user to scan or manually enter a barcode
 *   - looking_up: Loading indicator with "Finding product..."
 *   - evaluating: Loading indicator with "Evaluating nutrition..."
 *   - ready: Product image, name, brand, score, score band, confidence, and Replace/Remove actions
 *   - error: Clear error explanation with Retry and Replace actions
 *   - duplicate: Clear warning that barcode is already present with Replace/Remove actions
 */
import React from 'react';
import { View, Text, StyleSheet, Image, ActivityIndicator, Pressable } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import type { ComparisonSlot } from '../../features/comparison/types';
import { colors, semantic } from '../../theme/colors';
import { typography as typo } from '../../theme/typography';
import { spacing, borderRadius } from '../../theme/spacing';
import { Button } from '../ui/Button';

interface ComparisonSlotCardProps {
  slot: ComparisonSlot;
  onScan: (slotIndex: number) => void;
  onManualEntry: (slotIndex: number) => void;
  onRetry: (slotIndex: number) => void;
  onRemove: (slotIndex: number) => void;
  isOptional?: boolean;
}

export function ComparisonSlotCard({
  slot,
  onScan,
  onManualEntry,
  onRetry,
  onRemove,
  isOptional = false,
}: ComparisonSlotCardProps): React.JSX.Element {
  const slotNumber = slot.slotIndex + 1;

  // ── 1. EMPTY STATE ──────────────────────────────────────────
  if (slot.status === 'empty') {
    return (
      <View style={styles.card} testID={`slot-card-${slot.slotIndex}-empty`}>
        <View style={styles.headerRow}>
          <Text style={styles.slotLabel}>Product {slotNumber}</Text>
          {isOptional && <Text style={styles.optionalBadge}>Optional</Text>}
        </View>

        <View style={styles.emptyContainer}>
          <View style={styles.emptyIconCircle}>
            <Ionicons name="barcode-outline" size={32} color={colors.neutral[400]} />
          </View>
          <Text style={styles.emptyTitle}>Empty Slot</Text>
          <Text style={styles.emptySubtitle}>
            {isOptional
              ? 'Optionally add a 3rd product to compare.'
              : `Add product ${slotNumber} to compare.`}
          </Text>

          <View style={styles.emptyActions}>
            <Button
              title="Scan Product"
              onPress={() => onScan(slot.slotIndex)}
              variant="primary"
              icon="scan-outline"
              fullWidth
              testID={`slot-${slot.slotIndex}-scan-button`}
            />
            <Pressable
              onPress={() => onManualEntry(slot.slotIndex)}
              style={styles.manualEntryBtn}
              accessibilityRole="button"
              accessibilityLabel={`Enter barcode manually for slot ${slotNumber}`}
            >
              <Ionicons name="keypad-outline" size={16} color={colors.neutral[600]} />
              <Text style={styles.manualEntryText}>Enter manually</Text>
            </Pressable>
          </View>
        </View>
      </View>
    );
  }

  // ── 2. LOOKING UP STATE ─────────────────────────────────────
  if (slot.status === 'looking_up') {
    return (
      <View style={[styles.card, styles.loadingCard]} testID={`slot-card-${slot.slotIndex}-looking-up`}>
        <View style={styles.headerRow}>
          <Text style={styles.slotLabel}>Product {slotNumber}</Text>
          <Text style={styles.barcodeSubtext}>{slot.barcode}</Text>
        </View>
        <View style={styles.centerLoading}>
          <ActivityIndicator size="small" color={colors.primary[500]} />
          <Text style={styles.loadingStatusText}>Finding product...</Text>
        </View>
      </View>
    );
  }

  // ── 3. EVALUATING STATE ─────────────────────────────────────
  if (slot.status === 'evaluating') {
    return (
      <View style={[styles.card, styles.loadingCard]} testID={`slot-card-${slot.slotIndex}-evaluating`}>
        <View style={styles.headerRow}>
          <Text style={styles.slotLabel}>Product {slotNumber}</Text>
          <Text style={styles.barcodeSubtext}>{slot.barcode}</Text>
        </View>
        <View style={styles.centerLoading}>
          <ActivityIndicator size="small" color={colors.primary[500]} />
          <Text style={styles.loadingStatusText}>Evaluating nutrition...</Text>
        </View>
      </View>
    );
  }

  // ── 4. ERROR STATE ──────────────────────────────────────────
  if (slot.status === 'error') {
    return (
      <View style={[styles.card, styles.errorCard]} testID={`slot-card-${slot.slotIndex}-error`}>
        <View style={styles.headerRow}>
          <View style={styles.statusWithIcon}>
            <Ionicons name="alert-circle" size={18} color={colors.error.main} />
            <Text style={[styles.slotLabel, { color: colors.error.dark }]}>Product {slotNumber}</Text>
          </View>
          <Pressable onPress={() => onRemove(slot.slotIndex)} hitSlop={8}>
            <Ionicons name="close" size={20} color={colors.neutral[500]} />
          </Pressable>
        </View>

        <Text style={styles.errorText}>
          {slot.error ?? 'Lookup or evaluation failed for this barcode.'}
        </Text>

        <View style={styles.slotActionButtons}>
          <Button
            title="Retry"
            onPress={() => onRetry(slot.slotIndex)}
            variant="secondary"
            icon="refresh-outline"
            testID={`slot-${slot.slotIndex}-retry-button`}
          />
          <Button
            title="Replace"
            onPress={() => onScan(slot.slotIndex)}
            variant="ghost"
            icon="scan-outline"
            testID={`slot-${slot.slotIndex}-replace-button`}
          />
        </View>
      </View>
    );
  }

  // ── 5. DUPLICATE STATE ──────────────────────────────────────
  if (slot.status === 'duplicate') {
    return (
      <View style={[styles.card, styles.duplicateCard]} testID={`slot-card-${slot.slotIndex}-duplicate`}>
        <View style={styles.headerRow}>
          <View style={styles.statusWithIcon}>
            <Ionicons name="warning-outline" size={18} color={colors.warning.main} />
            <Text style={[styles.slotLabel, { color: colors.warning.dark }]}>
              Duplicate Product {slotNumber}
            </Text>
          </View>
          <Pressable onPress={() => onRemove(slot.slotIndex)} hitSlop={8}>
            <Ionicons name="close" size={20} color={colors.neutral[500]} />
          </Pressable>
        </View>

        <Text style={styles.duplicateText}>
          This barcode is already included in your comparison. Please scan a different product.
        </Text>

        <View style={styles.slotActionButtons}>
          <Button
            title="Scan Different Product"
            onPress={() => onScan(slot.slotIndex)}
            variant="primary"
            icon="scan-outline"
            testID={`slot-${slot.slotIndex}-replace-duplicate-button`}
          />
        </View>
      </View>
    );
  }

  // ── 6. READY STATE ──────────────────────────────────────────
  const p = slot.product;
  const e = slot.evaluation;
  if (!p || !e) return <View />;

  const scoreText = e.generalScore !== null ? `${e.generalScore}` : 'N/A';
  const bandLabel = e.scoreBand ? e.scoreBand.label : 'Evaluating';
  const bandBg = e.scoreBand ? e.scoreBand.colorHex : colors.neutral[300];
  const bandColor = e.scoreBand ? e.scoreBand.textColorHex : '#FFFFFF';

  return (
    <View style={[styles.card, styles.readyCard]} testID={`slot-card-${slot.slotIndex}-ready`}>
      <View style={styles.headerRow}>
        <Text style={styles.slotLabel}>Product {slotNumber}</Text>
        <Pressable
          onPress={() => onRemove(slot.slotIndex)}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel={`Remove product ${slotNumber}`}
        >
          <Ionicons name="close-circle-outline" size={22} color={colors.neutral[400]} />
        </Pressable>
      </View>

      <View style={styles.readyContent}>
        {/* Product Image */}
        {p.imageUrl ? (
          <Image source={{ uri: p.imageUrl }} style={styles.productThumb} resizeMode="contain" />
        ) : (
          <View style={styles.productThumbPlaceholder}>
            <Ionicons name="fast-food-outline" size={24} color={colors.neutral[400]} />
          </View>
        )}

        {/* Product Details */}
        <View style={styles.productInfo}>
          <Text style={styles.productName} numberOfLines={2}>
            {p.name || 'Unnamed Product'}
          </Text>
          {p.brand && (
            <Text style={styles.productBrand} numberOfLines={1}>
              {p.brand}
            </Text>
          )}

          {/* Score & Band pill */}
          <View style={styles.metricsRow}>
            <View style={[styles.scoreBadge, { backgroundColor: bandBg }]}>
              <Text style={[styles.scoreValue, { color: bandColor }]}>{scoreText}</Text>
              <Text style={[styles.scoreOutOf, { color: bandColor }]}>/100</Text>
            </View>
            <Text style={styles.bandLabelText}>{bandLabel}</Text>
            <View style={styles.confidencePill}>
              <Text style={styles.confidenceText}>{e.dataQuality.confidence} Confidence</Text>
            </View>
          </View>
        </View>
      </View>

      {/* Footer controls: Replace */}
      <View style={styles.readyFooter}>
        <Pressable
          onPress={() => onScan(slot.slotIndex)}
          style={styles.replaceLink}
          accessibilityRole="button"
          accessibilityLabel={`Replace product ${slotNumber}`}
        >
          <Ionicons name="swap-horizontal-outline" size={16} color={colors.neutral[600]} />
          <Text style={styles.replaceLinkText}>Replace Product</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: semantic.surface,
    borderRadius: borderRadius.lg,
    padding: spacing.base,
    borderWidth: 1,
    borderColor: colors.neutral[200],
    marginBottom: spacing.md,
  },
  readyCard: {
    borderColor: colors.primary[300],
  },
  loadingCard: {
    borderColor: colors.primary[200],
    backgroundColor: colors.neutral[50],
  },
  errorCard: {
    borderColor: colors.error.light,
    backgroundColor: '#FFF5F5',
  },
  duplicateCard: {
    borderColor: colors.warning.light,
    backgroundColor: '#FFFBF0',
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  slotLabel: {
    ...typo.labelMd,
    color: semantic.textSecondary,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  optionalBadge: {
    ...typo.caption,
    color: colors.neutral[500],
    backgroundColor: colors.neutral[150],
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
    borderRadius: borderRadius.sm,
  },
  barcodeSubtext: {
    ...typo.caption,
    color: colors.neutral[500],
    fontFamily: 'monospace',
  },
  statusWithIcon: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },

  // ── Empty State ─────────────────────────────────────────────
  emptyContainer: {
    alignItems: 'center',
    paddingVertical: spacing.md,
  },
  emptyIconCircle: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: colors.neutral[100],
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.sm,
  },
  emptyTitle: {
    ...typo.headingSm,
    color: semantic.textPrimary,
    marginBottom: 2,
  },
  emptySubtitle: {
    ...typo.bodySm,
    color: semantic.textSecondary,
    marginBottom: spacing.base,
    textAlign: 'center',
  },
  emptyActions: {
    width: '100%',
    gap: spacing.xs,
  },
  manualEntryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.xs,
    gap: 4,
  },
  manualEntryText: {
    ...typo.bodySm,
    color: colors.neutral[600],
  },

  // ── Loading ─────────────────────────────────────────────────
  centerLoading: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.xl,
    gap: spacing.sm,
  },
  loadingStatusText: {
    ...typo.bodyMd,
    color: colors.primary[700],
    fontWeight: '500',
  },

  // ── Error & Duplicate ───────────────────────────────────────
  errorText: {
    ...typo.bodySm,
    color: colors.error.dark,
    marginVertical: spacing.sm,
    lineHeight: 18,
  },
  duplicateText: {
    ...typo.bodySm,
    color: colors.warning.dark,
    marginVertical: spacing.sm,
    lineHeight: 18,
  },
  slotActionButtons: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginTop: spacing.xs,
  },

  // ── Ready State ─────────────────────────────────────────────
  readyContent: {
    flexDirection: 'row',
    gap: spacing.md,
    alignItems: 'center',
  },
  productThumb: {
    width: 64,
    height: 64,
    borderRadius: borderRadius.md,
    backgroundColor: colors.neutral[100],
  },
  productThumbPlaceholder: {
    width: 64,
    height: 64,
    borderRadius: borderRadius.md,
    backgroundColor: colors.neutral[100],
    alignItems: 'center',
    justifyContent: 'center',
  },
  productInfo: {
    flex: 1,
  },
  productName: {
    ...typo.headingSm,
    color: semantic.textPrimary,
  },
  productBrand: {
    ...typo.caption,
    color: semantic.textSecondary,
    marginBottom: spacing.xs,
  },
  metricsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    flexWrap: 'wrap',
  },
  scoreBadge: {
    flexDirection: 'row',
    alignItems: 'baseline',
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
    borderRadius: borderRadius.sm,
  },
  scoreValue: {
    ...typo.labelLg,
    fontWeight: '700',
  },
  scoreOutOf: {
    ...typo.caption,
    fontSize: 10,
    opacity: 0.9,
  },
  bandLabelText: {
    ...typo.caption,
    fontWeight: '600',
    color: semantic.textPrimary,
  },
  confidencePill: {
    backgroundColor: colors.neutral[150],
    paddingHorizontal: spacing.xs,
    paddingVertical: 1,
    borderRadius: borderRadius.xs,
  },
  confidenceText: {
    ...typo.caption,
    fontSize: 10,
    color: semantic.textSecondary,
  },
  readyFooter: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    marginTop: spacing.sm,
    paddingTop: spacing.xs,
    borderTopWidth: 1,
    borderTopColor: colors.neutral[150],
  },
  replaceLink: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingVertical: 2,
  },
  replaceLinkText: {
    ...typo.caption,
    color: colors.neutral[600],
    fontWeight: '500',
  },
});

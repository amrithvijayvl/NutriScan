/**
 * NutriScan — Product Detail Screen
 *
 * Displays full product information after a barcode lookup.
 * Handles all states: loading, found, not found, and error.
 *
 * Route params:
 *   - barcode: string (required) — the product barcode to look up
 */
import React, { useEffect, useMemo, useState } from 'react';
import { View, Text, ScrollView, StyleSheet } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';

import { Button } from '../src/components/ui/Button';
import { IconButton } from '../src/components/ui/IconButton';
import { NutritionCard } from '../src/components/product/NutritionCard';
import { IngredientsSection } from '../src/components/product/IngredientsSection';
import { AllergensSection } from '../src/components/product/AllergensSection';
import { ProductSkeleton } from '../src/components/product/ProductSkeleton';
import { EvaluationPanel } from '../src/components/evaluation/EvaluationPanel';
import { CriticalAlerts, HealthProfileSummary, KeyFindings, NutrientHighlights, ProductQuickOverview, IncompletePackagingNotice } from '../src/components/product/QuickProductOverview';
import { PackagingScanFallback } from '../src/components/packaging/PackagingScanFallback';
import { ExpandableAnalysisSection } from '../src/components/ui/ExpandableAnalysisSection';
import { useProductLookup } from '../src/features/product/hooks/useProductLookup';
import { getRecentSearch, saveRecentSearch, type RecentSearch } from '../src/features/recentSearches/recentSearches';
import { isValidBarcodeString } from '../src/utils/barcode';
import { colors, semantic } from '../src/theme/colors';
import { typography as typo } from '../src/theme/typography';
import { spacing, borderRadius } from '../src/theme/spacing';

export default function ProductScreen(): React.JSX.Element {
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ barcode?: string; recent?: string }>();

  // Validate barcode param
  const barcode = useMemo(() => {
    const raw = typeof params.barcode === 'string' ? params.barcode.trim() : '';
    return isValidBarcodeString(raw) ? raw : null;
  }, [params.barcode]);

  // Handle invalid barcode param
  if (!barcode) {
    return (
      <View
        style={[
          styles.container,
          {
            paddingTop: insets.top + spacing.xl,
            paddingBottom: Math.max(insets.bottom, spacing['2xl']),
          },
        ]}
      >
        <View style={styles.topBar}>
          <IconButton
            icon="arrow-back"
            onPress={() => router.replace('/')}
            accessibilityLabel="Go back"
            backgroundColor={colors.neutral[100]}
            color={colors.neutral[700]}
            testID="product-back-button"
          />
        </View>
        <View style={styles.centerContent}>
          <View style={styles.errorIconContainer}>
            <Ionicons name="alert-circle-outline" size={48} color={colors.error.main} />
          </View>
          <Text style={styles.stateTitle}>Invalid Barcode</Text>
          <Text style={styles.stateSubtitle}>
            The barcode data could not be loaded. Please try scanning again.
          </Text>
          <View style={styles.stateActions}>
            <Button
              title="Scan a Barcode"
              onPress={() => router.replace('/')}
              variant="primary"
              icon="scan-outline"
              fullWidth
            />
            <Button
              title="Go Home"
              onPress={() => router.replace('/')}
              variant="ghost"
              fullWidth
            />
          </View>
        </View>
      </View>
    );
  }

  return <ProductContent barcode={barcode} insets={insets} fromRecent={params.recent === '1'} />;
}

import { useSessionProfile } from '../src/features/evaluation/hooks/useSessionProfile';
import { useEvaluation } from '../src/features/evaluation/hooks/useEvaluation';
import { useComparison } from '../src/features/comparison/context/ComparisonContext';

// ── Product Content (valid barcode) ─────────────────────────────
interface ProductContentProps {
  barcode: string;
  insets: { top: number; bottom: number };
  fromRecent: boolean;
}

function ProductContent({ barcode, insets, fromRecent }: ProductContentProps): React.JSX.Element {
  const [recentSearch, setRecentSearch] = useState<RecentSearch | null>(null);
  const [loadingRecentSearch, setLoadingRecentSearch] = useState(fromRecent);
  const [showFullAnalysis, setShowFullAnalysis] = useState(false);

  useEffect(() => {
    if (!fromRecent) {
      setRecentSearch(null);
      setLoadingRecentSearch(false);
      return;
    }

    let cancelled = false;
    setLoadingRecentSearch(true);
    void getRecentSearch(barcode).then((entry) => {
      if (!cancelled) {
        setRecentSearch(entry);
        setLoadingRecentSearch(false);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [barcode, fromRecent]);

  const { state, product, errorMessage, retry } = useProductLookup(barcode, {
    initialProduct: recentSearch?.product,
    enabled: !fromRecent || !loadingRecentSearch,
  });
  const { activeProfile, setProfile } = useSessionProfile();
  const { evaluation } = useEvaluation(product, activeProfile);
  const { initSessionWithProduct } = useComparison();

  // Stored product snapshots are always evaluated with the currently installed
  // engine, so a rule version change cannot show an out-of-date score.
  useEffect(() => {
    // Opening a history item must not change its "last scanned" timestamp.
    // If the entry disappeared before navigation, a fresh lookup can restore it.
    if (state === 'found' && product && evaluation && (!fromRecent || !recentSearch)) {
      void saveRecentSearch(product, evaluation);
    }
  }, [evaluation, fromRecent, product, recentSearch, state]);

  const handleScanAnother = () => {
    router.replace('/');
  };

  const handleManualEntry = () => {
    router.replace('/manual-entry');
  };

  const handleScanIngredients = () => {
    router.push({
      pathname: '/package-scanner',
      params: { barcode, mode: 'ingredients' },
    });
  };

  const handleScanNutrition = () => {
    router.push({
      pathname: '/package-scanner',
      params: { barcode, mode: 'nutrition' },
    });
  };

  const handleScanBoth = () => {
    router.push({
      pathname: '/package-scanner',
      params: { barcode, mode: 'both' },
    });
  };

  const handleManualProductEntry = () => {
    router.push({
      pathname: '/manual-product-entry',
      params: { barcode },
    });
  };

  const handleGoHome = () => {
    router.replace('/');
  };

  const handleCompareThisProduct = () => {
    if (product && evaluation) {
      initSessionWithProduct(product, evaluation);
      router.push('/compare');
    }
  };

  // ── Top Bar (always visible) ──────────────────────────────────
  const topBar = (
    <View style={styles.topBar}>
      <IconButton
        icon="arrow-back"
        onPress={handleGoHome}
        accessibilityLabel="Back to home"
        backgroundColor={colors.neutral[100]}
        color={colors.neutral[700]}
        testID="product-back-button"
      />
    </View>
  );

  // ── Loading State ─────────────────────────────────────────────
  if (state === 'loading') {
    return (
      <View
        style={[
          styles.container,
          {
            paddingTop: insets.top + spacing.xl,
            paddingBottom: Math.max(insets.bottom, spacing['2xl']),
          },
        ]}
      >
        {topBar}
        <ProductSkeleton />
      </View>
    );
  }

  // ── Not Found State ───────────────────────────────────────────
  if (state === 'not_found') {
    return (
      <View
        style={[
          styles.container,
          {
            paddingTop: insets.top + spacing.xl,
            paddingBottom: Math.max(insets.bottom, spacing['2xl']),
          },
        ]}
      >
        {topBar}
        <ScrollView
          contentContainerStyle={styles.fallbackScrollContent}
          showsVerticalScrollIndicator={false}
        >
          <PackagingScanFallback
            barcode={barcode}
            onScanIngredients={handleScanIngredients}
            onScanNutrition={handleScanNutrition}
            onScanBoth={handleScanBoth}
            onManualEntry={handleManualProductEntry}
            onRetry={retry}
            onCancel={handleGoHome}
          />
        </ScrollView>
      </View>
    );
  }

  // ── Error State ───────────────────────────────────────────────
  if (state === 'error') {
    return (
      <View
        style={[
          styles.container,
          {
            paddingTop: insets.top + spacing.xl,
            paddingBottom: Math.max(insets.bottom, spacing['2xl']),
          },
        ]}
      >
        {topBar}
        <View style={styles.centerContent}>
          <View style={styles.errorIconContainer}>
            <Ionicons name="cloud-offline-outline" size={48} color={colors.error.main} />
          </View>
          <Text style={styles.stateTitle}>Something Went Wrong</Text>
          <Text style={styles.stateSubtitle}>
            {errorMessage ?? 'Unable to look up this product. Please try again.'}
          </Text>
          <View style={styles.stateActions}>
            <Button
              title="Retry"
              onPress={retry}
              variant="primary"
              icon="refresh-outline"
              fullWidth
              testID="product-retry"
            />
            <Button
              title="Scan Another"
              onPress={handleScanAnother}
              variant="secondary"
              icon="scan-outline"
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
      </View>
    );
  }

  // ── Found State ───────────────────────────────────────────────
  if (!product) return <View />; // Type guard — should never happen

  return (
    <ScrollView
      style={[
        styles.scrollContainer,
        { backgroundColor: semantic.background },
      ]}
      contentContainerStyle={[
        styles.scrollContent,
        {
          paddingTop: insets.top + spacing.xl,
          paddingBottom: Math.max(insets.bottom, spacing['2xl']) + spacing.xl,
        },
      ]}
      showsVerticalScrollIndicator={false}
    >
      {topBar}

      <ProductQuickOverview product={product} evaluation={evaluation} />

      <IncompletePackagingNotice
        product={product}
        onScanIngredients={handleScanIngredients}
        onScanNutrition={handleScanNutrition}
      />

      {evaluation && <CriticalAlerts evaluation={evaluation} />}

      <NutrientHighlights product={product} evaluation={evaluation} />

      {evaluation && <KeyFindings evaluation={evaluation} />}

      <HealthProfileSummary
        activeProfile={activeProfile}
        onSelectProfile={setProfile}
        evaluation={evaluation}
      />

      {/* Compare This Product Banner / Action */}
      <View style={styles.compareTopContainer}>
        <Button
          title="Compare This Product"
          onPress={handleCompareThisProduct}
          variant="primary"
          icon="git-compare-outline"
          fullWidth
          testID="product-compare-this-button"
        />
      </View>

      <Button
        title={showFullAnalysis ? 'Hide Full Analysis' : 'View Full Analysis'}
        onPress={() => setShowFullAnalysis((visible) => !visible)}
        variant="secondary"
        icon={showFullAnalysis ? 'chevron-up-outline' : 'chevron-down-outline'}
        fullWidth
      />

      {showFullAnalysis && (
        <View style={styles.fullAnalysis}>
          <View style={styles.fullAnalysisHeader}>
            <Ionicons name="analytics-outline" size={20} color={colors.primary[600]} />
            <Text style={styles.fullAnalysisTitle}>Complete Product Analysis</Text>
          </View>
          <EvaluationPanel
            product={product}
            activeProfile={activeProfile}
            onSelectProfile={setProfile}
            evaluation={evaluation}
          />
          <ExpandableAnalysisSection
            title="Complete Nutrition Facts Table"
            subtitle="Per 100g and per-serving breakdown"
            icon="nutrition-outline"
            defaultExpanded
          >
            <NutritionCard nutrition={product.nutrition} />
          </ExpandableAnalysisSection>

          <ExpandableAnalysisSection
            title="Ingredients & Additives"
            subtitle="Full ingredients list and additive detection"
            icon="list-outline"
            defaultExpanded
          >
            <IngredientsSection ingredientsText={product.ingredientsText} />
          </ExpandableAnalysisSection>

          <ExpandableAnalysisSection
            title="Allergen Screening"
            subtitle="Identified allergen declarations"
            icon="warning-outline"
            defaultExpanded
          >
            <AllergensSection allergens={product.allergens} />
          </ExpandableAnalysisSection>
        </View>
      )}

      {/* Informational Disclaimer & Timestamp */}
      {evaluation && (
        <View style={styles.disclaimerSection}>
          <View style={styles.metaRow}>
            <Ionicons name="time-outline" size={14} color={colors.neutral[500]} />
            <Text style={styles.metaText}>
              Source: {evaluation.dataSource} • Evaluated: {new Date(evaluation.evaluatedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} • Rules v{evaluation.ruleEngineVersion}
            </Text>
          </View>
          <Text style={styles.disclaimerText}>
            NutriScan evaluations are deterministic screenings based on Open Food Facts data. They are provided for informational and educational purposes and do not constitute personalized medical or dietary advice.
          </Text>
        </View>
      )}

      {/* Actions */}
      <View style={styles.bottomActions}>
        <Button
          title="Compare This Product"
          onPress={handleCompareThisProduct}
          variant="primary"
          icon="git-compare-outline"
          fullWidth
          testID="product-compare-bottom-button"
        />
        <Button
          title="Scan Another Product"
          onPress={handleScanAnother}
          variant="secondary"
          icon="scan-outline"
          fullWidth
          testID="product-scan-another"
        />
        <Button
          title="Enter Manually"
          onPress={handleManualEntry}
          variant="ghost"
          icon="keypad-outline"
          fullWidth
        />
      </View>
    </ScrollView>
  );
}

// ── Styles ──────────────────────────────────────────────────────
const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: semantic.background,
    paddingHorizontal: spacing.xl,
  },
  scrollContainer: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: spacing.xl,
  },

  // ── Top Bar ───────────────────────────────────────────────────
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
  },

  // ── Center Content (error/not-found states) ───────────────────
  centerContent: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },

  // ── State Icons ───────────────────────────────────────────────
  errorIconContainer: {
    width: 88,
    height: 88,
    borderRadius: 44,
    backgroundColor: colors.error.light,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.xl,
  },
  notFoundIconContainer: {
    width: 88,
    height: 88,
    borderRadius: 44,
    backgroundColor: colors.neutral[100],
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.xl,
  },

  // ── State Typography ──────────────────────────────────────────
  stateTitle: {
    ...typo.headingLg,
    color: semantic.textPrimary,
    textAlign: 'center',
    marginBottom: spacing.sm,
  },
  stateSubtitle: {
    ...typo.bodyMd,
    color: semantic.textSecondary,
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: spacing.xl,
    paddingHorizontal: spacing.base,
  },
  stateActions: {
    width: '100%',
    gap: spacing.md,
    marginTop: spacing.lg,
  },

  // ── Barcode Display ───────────────────────────────────────────
  barcodeDisplay: {
    backgroundColor: colors.neutral[100],
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    borderRadius: borderRadius.sm,
  },
  barcodeDisplayText: {
    fontFamily: 'monospace',
    fontSize: 16,
    letterSpacing: 2,
    color: semantic.textSecondary,
  },

  // ── Product Sections ──────────────────────────────────────────
  section: {
    marginTop: spacing.lg,
  },
  fullAnalysis: {
    marginTop: spacing.lg,
  },
  fullAnalysisHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    marginBottom: spacing.md,
    paddingBottom: spacing.xs,
    borderBottomWidth: 1,
    borderBottomColor: colors.neutral[200],
  },
  fullAnalysisTitle: {
    ...typo.headingSm,
    color: semantic.textPrimary,
  },

  // ── Compare Top Action ────────────────────────────────────────
  compareTopContainer: {
    marginTop: spacing.md,
    marginBottom: spacing.xs,
  },

  // ── Disclaimer & Meta ─────────────────────────────────────────
  disclaimerSection: {
    marginTop: spacing['2xl'],
    padding: spacing.base,
    backgroundColor: colors.neutral[100],
    borderRadius: borderRadius.md,
    gap: spacing.xs,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  metaText: {
    ...typo.caption,
    color: semantic.textSecondary,
    fontSize: 12,
  },
  disclaimerText: {
    ...typo.caption,
    color: semantic.textTertiary,
    fontSize: 11,
    lineHeight: 16,
  },

  // ── Bottom Actions ────────────────────────────────────────────
  bottomActions: {
    marginTop: spacing['2xl'],
    gap: spacing.md,
  },
  fallbackScrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingBottom: spacing['2xl'],
  },
});

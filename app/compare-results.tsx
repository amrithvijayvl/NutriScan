/**
 * NutriScan — Comparison Results Screen
 *
 * Visual-first comparison between 2 or 3 food products:
 *  1. Comparison status
 *  2. Product scores side by side
 *  3. Better Match recommendation, only when justified
 *  4. Maximum 3 important nutrient differences
 *  5. Side-by-side horizontal comparison bars using the same scale for each nutrient
 *  6. Compact Health Profile Lens with visual indicators
 *  7. Expandable "View Detailed Comparison" action
 *
 * Rules:
 *  - Do not exaggerate small differences or force a winner when closely matched
 *  - Critical safety and regulatory alerts remain visible in default view
 *  - Full analysis accessible through expandable sections
 */
import React, { useEffect, useMemo, useState } from 'react';
import { View, Text, StyleSheet, ScrollView } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';

import { IconButton } from '../src/components/ui/IconButton';
import { Button } from '../src/components/ui/Button';
import { ComparisonRecommendationCard } from '../src/components/comparison/ComparisonRecommendationCard';
import { ProductComparisonCard } from '../src/components/comparison/ProductComparisonCard';
import { NutrientComparisonTable } from '../src/components/comparison/NutrientComparisonTable';
import { ScoreComparison, VisualNutrientComparison } from '../src/components/comparison/VisualComparison';
import { useComparison } from '../src/features/comparison/context/ComparisonContext';
import { goHome } from '../src/utils/navigation';
import { PortionComparison } from '../src/components/comparison/PortionComparison';
import { saveRecentComparison } from '../src/features/recentSearches/recentComparisons';
import { compareEvaluatedProducts } from '../src/features/comparison/services/comparisonEngine';
import { colors, semantic } from '../src/theme/colors';
import { typography as typo } from '../src/theme/typography';
import { spacing, borderRadius, elevation } from '../src/theme/spacing';

import { ProfileSelector, HEALTH_PROFILE_OPTIONS } from '../src/components/ui/ProfileSelector';
import { ExpandableAnalysisSection } from '../src/components/ui/ExpandableAnalysisSection';

export default function CompareResultsScreen(): React.JSX.Element {
  const insets = useSafeAreaInsets();
  const { slots, readyCount, activeProfile, setProfile, clearSession } = useComparison();
  const [showDetailedComparison, setShowDetailedComparison] = useState(false);

  // Guard against insufficient ready slots
  const analysis = useMemo(() => {
    if (readyCount < 2) return null;
    try {
      return compareEvaluatedProducts(slots, activeProfile);
    } catch {
      return null;
    }
  }, [slots, readyCount, activeProfile]);

  // Record this comparison in the device history (upserted, so re-renders and
  // profile changes never create duplicates).
  useEffect(() => {
    if (!analysis) return;
    void saveRecentComparison(
      analysis.products.map((p) => ({
        product: p.product,
        score: p.generalScore,
        bandLabel: p.scoreBand?.label ?? null,
        bandColorHex: p.scoreBand?.colorHex ?? null,
      })),
      analysis.activeProfile,
    );
  }, [analysis]);

  // Check for regulatory alerts across any compared product
  const productsWithAlerts = useMemo(() => {
    if (!analysis) return [];
    return analysis.products.filter((p) => p.evaluation.regulatoryAlerts.length > 0);
  }, [analysis]);

  const handleBack = () => {
    router.back();
  };

  // Home hosts the live scanner, so a new scan starts from there.
  const handleNewScan = () => {
    clearSession();
    goHome();
  };

  const handleGoHome = () => {
    goHome();
  };

  if (!analysis) {
    return (
      <View
        style={[
          styles.container,
          {
            paddingTop: insets.top + spacing.xl,
            paddingBottom: Math.max(insets.bottom, spacing.xl),
          },
        ]}
      >
        <View style={styles.topBar}>
          <IconButton
            icon="arrow-back"
            onPress={handleBack}
            accessibilityLabel="Go back"
            backgroundColor={colors.neutral[100]}
            color={colors.neutral[700]}
          />
        </View>
        <View style={styles.emptyContainer}>
          <Ionicons name="alert-circle-outline" size={48} color={colors.warning.main} />
          <Text style={styles.emptyTitle}>Insufficient Comparison Data</Text>
          <Text style={styles.emptySubtitle}>
            At least 2 products with completed evaluations are required to display comparison results.
          </Text>
          <Button
            title="Return to Setup"
            onPress={handleBack}
            variant="primary"
            icon="arrow-back"
          />
        </View>
      </View>
    );
  }

  const selectedProfileOption =
    HEALTH_PROFILE_OPTIONS.find((p) => p.key === activeProfile) ?? HEALTH_PROFILE_OPTIONS[0]!;

  return (
    <View
      style={[
        styles.container,
        {
          paddingTop: insets.top + spacing.sm,
          paddingBottom: Math.max(insets.bottom, spacing.xl),
        },
      ]}
    >
      {/* ── Top Bar ───────────────────────────────────────────── */}
      <View style={styles.topBar}>
        <IconButton
          icon="arrow-back"
          onPress={handleBack}
          accessibilityLabel="Back to setup"
          backgroundColor={colors.neutral[100]}
          color={colors.neutral[700]}
        />
        <Text style={styles.topBarTitle}>Comparison Results</Text>
        <Button
          title="New Scan"
          onPress={handleNewScan}
          variant="ghost"
          accessibilityLabel="Start a new scan"
        />
      </View>

      <ScrollView
        style={styles.scrollArea}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* ── 1. Comparison Status ─────────────────────────────── */}
        <View style={styles.statusBanner}>
          <View style={styles.statusLeft}>
            <View style={styles.statusIconBox}>
              <Ionicons name="git-compare-outline" size={16} color={colors.primary[700]} />
            </View>
            <View>
              <Text style={styles.statusTitle}>
                {analysis.products.length} Products Compared
              </Text>
              <Text style={styles.statusSubtitle}>Deterministic Rule Evaluation • v1.0</Text>
            </View>
          </View>
          <View style={styles.statusBadge}>
            <View style={styles.statusPulse} />
            <Text style={styles.statusBadgeText}>Screening Complete</Text>
          </View>
        </View>

        {/* ── 2. Product Scores Side by Side ───────────────────── */}
        <ScoreComparison
          products={analysis.products}
          winnerSlotIndex={analysis.winnerSlotIndex}
          outcome={analysis.outcome}
        />

        {/* ── Important Safety & Regulatory Alerts (Default View) ── */}
        {productsWithAlerts.length > 0 && (
          <View style={styles.regulatoryAlertBanner}>
            <View style={styles.regulatoryHeader}>
              <Ionicons name="shield-half-outline" size={18} color={colors.error.dark} />
              <Text style={styles.regulatoryTitle}>Regulatory & Safety Alerts</Text>
            </View>
            {productsWithAlerts.map((item) =>
              item.evaluation.regulatoryAlerts.map((alert, idx) => (
                <View key={`${item.slotIndex}-${idx}`} style={styles.regulatoryRow}>
                  <Text style={styles.regulatoryProductPrefix}>
                    {item.product.name ?? `Product ${item.slotIndex + 1}`}:
                  </Text>
                  <Text style={styles.regulatoryText}>
                    [{alert.regulatoryStatus}] {alert.explanation}
                  </Text>
                </View>
              )),
            )}
          </View>
        )}

        {/* ── 3 & 4. Better Match Recommendation & Max 3 Differentiators ── */}
        <ComparisonRecommendationCard analysis={analysis} />

        {/* ── Real-world portions (automatic; scores stay per 100 g) ── */}
        <PortionComparison products={analysis.products.map((p) => p.product)} />

        {/* ── 5. Side-by-Side Horizontal Comparison Bars (Shared Scale) ── */}
        <VisualNutrientComparison
          rows={analysis.nutrientRows}
          products={analysis.products}
        />

        {/* ── 6. Compact Health Profile Lens ───────────────────── */}
        <View style={styles.profileSectionCard}>
          <View style={styles.profileHeader}>
            <View style={styles.profileHeaderLeft}>
              <Ionicons name="person-circle-outline" size={18} color={colors.primary[600]} />
              <Text style={styles.profileTitle}>Health Profile Lens</Text>
            </View>
            <View style={styles.sessionPill}>
              <Text style={styles.sessionPillText}>SESSION ONLY</Text>
            </View>
          </View>
          <Text style={styles.profileSubtitle}>
            Compare through the lens of a specific dietary condition. Does not alter general scores.
          </Text>

          {/* Profile Selector Chips */}
          <ProfileSelector
            activeProfile={activeProfile}
            onSelectProfile={setProfile}
          />

          {/* Compact Condition Findings per Product */}
          {activeProfile !== 'general' ? (
            <View style={styles.profileFindingsContainer}>
              <Text style={styles.conditionSubhead}>
                Condition Screening: {selectedProfileOption.label}
              </Text>
              <View style={styles.profileProductsGrid}>
                {analysis.products.map((item) => {
                  const findings = item.evaluation.profileFindings;
                  const isClean = findings.length === 0;

                  return (
                    <View key={item.slotIndex} style={styles.conditionProductCard}>
                      <View style={styles.conditionCardHeader}>
                        <Text style={styles.conditionProductName} numberOfLines={1}>
                          {item.product.name || `Product ${item.slotIndex + 1}`}
                        </Text>
                        <View
                          style={[
                            styles.conditionStatusBadge,
                            { backgroundColor: isClean ? colors.success.light : colors.warning.light },
                          ]}
                        >
                          <Ionicons
                            name={isClean ? 'checkmark-circle' : 'alert-circle'}
                            size={12}
                            color={isClean ? colors.success.dark : colors.warning.dark}
                          />
                          <Text
                            style={[
                              styles.conditionStatusText,
                              { color: isClean ? colors.success.dark : colors.warning.dark },
                            ]}
                          >
                            {isClean ? 'Compatible' : `${findings.length} Alert`}
                          </Text>
                        </View>
                      </View>

                      {isClean ? (
                        <Text style={styles.conditionCleanText}>
                          No concerns detected for this condition.
                        </Text>
                      ) : (
                        findings.slice(0, 1).map((f, i) => (
                          <Text key={i} style={styles.conditionAlertText} numberOfLines={2}>
                            • [{f.severity.toUpperCase()}] {f.explanation}
                          </Text>
                        ))
                      )}
                    </View>
                  );
                })}
              </View>
            </View>
          ) : (
            <View style={styles.generalLensNote}>
              <Ionicons name="information-circle-outline" size={14} color={colors.neutral[500]} />
              <Text style={styles.generalLensNoteText}>
                General profile active. Select Diabetes or Blood Pressure above to view condition-specific advisories.
              </Text>
            </View>
          )}
        </View>

        {/* ── 7. View Detailed Comparison Action (Expandable) ───── */}
        <View style={styles.expandActionContainer}>
          <Button
            title={showDetailedComparison ? 'Hide Detailed Comparison' : 'View Detailed Comparison'}
            onPress={() => setShowDetailedComparison((v) => !v)}
            variant="secondary"
            icon={showDetailedComparison ? 'chevron-up-outline' : 'chevron-down-outline'}
            fullWidth
            testID="compare-view-detailed-toggle"
          />
        </View>

        {/* ── Full Detailed Comparison Content ──────────────────── */}
        {showDetailedComparison && (
          <View style={styles.detailedSectionContainer}>
            {/* Detailed Product Breakdown */}
            <ExpandableAnalysisSection
              title="Product Summaries & Findings"
              subtitle="Full positive and negative rule contributions"
              icon="reader-outline"
              defaultExpanded
            >
              <View style={styles.productsSection}>
                {analysis.products.map((summary) => (
                  <ProductComparisonCard
                    key={summary.slotIndex}
                    summary={summary}
                    isWinner={analysis.outcome === 'winner' && summary.slotIndex === analysis.winnerSlotIndex}
                  />
                ))}
              </View>
            </ExpandableAnalysisSection>

            {/* Complete Tabular Matrix */}
            <ExpandableAnalysisSection
              title="Complete Per-100g Nutrient Matrix"
              subtitle="All 10 normalized nutritional metrics"
              icon="grid-outline"
              defaultExpanded
            >
              <NutrientComparisonTable
                rows={analysis.nutrientRows}
                products={analysis.products}
              />
            </ExpandableAnalysisSection>
          </View>
        )}

        {/* ── Informational Disclaimer & Meta ─────────────────── */}
        <View style={styles.disclaimerContainer}>
          <View style={styles.disclaimerRow}>
            <Ionicons name="information-circle-outline" size={16} color={colors.neutral[500]} />
            <Text style={styles.disclaimerText}>
              NutriScan comparison rankings are deterministic evaluations based on Open Food Facts nutrient data and the NutriScan Rule Engine v1.0. Recommendations are informational and do not replace personalized medical or nutritional counsel.
            </Text>
          </View>
        </View>

        {/* ── Bottom Actions ───────────────────────────────────── */}
        <View style={styles.actionsContainer}>
          <Button
            title="Adjust Products in Comparison"
            onPress={handleBack}
            variant="secondary"
            icon="options-outline"
            fullWidth
          />
          <Button
            title="Scan a New Product"
            onPress={handleNewScan}
            variant="primary"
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
      </ScrollView>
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
  emptyContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.xl,
    gap: spacing.md,
  },
  emptyTitle: {
    ...typo.headingMd,
    color: semantic.textPrimary,
    textAlign: 'center',
  },
  emptySubtitle: {
    ...typo.bodyMd,
    color: semantic.textSecondary,
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: spacing.lg,
  },

  // ── 1. Status Banner ──────────────────────────────────────────────
  statusBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: semantic.surfaceRaised,
    borderRadius: borderRadius.lg,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.neutral[200],
    marginBottom: spacing.base,
    ...elevation.sm,
  },
  statusLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    flex: 1,
  },
  statusIconBox: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: colors.primary[50],
    alignItems: 'center',
    justifyContent: 'center',
  },
  statusTitle: {
    ...typo.labelMd,
    fontFamily: 'Inter_600SemiBold',
    color: semantic.textPrimary,
  },
  statusSubtitle: {
    ...typo.caption,
    color: semantic.textTertiary,
    fontSize: 10,
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.success.light,
    paddingHorizontal: spacing.sm,
    paddingVertical: 3,
    borderRadius: borderRadius.full,
  },
  statusPulse: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: colors.success.dark,
  },
  statusBadgeText: {
    ...typo.caption,
    fontFamily: 'Inter_600SemiBold',
    color: colors.success.dark,
    fontSize: 10,
  },

  // ── Regulatory Alert Banner ───────────────────────────────────────
  regulatoryAlertBanner: {
    backgroundColor: colors.error.light,
    borderWidth: 1.5,
    borderColor: '#FECACA',
    borderRadius: borderRadius.lg,
    padding: spacing.base,
    marginBottom: spacing.base,
    gap: spacing.xs,
  },
  regulatoryHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    marginBottom: 2,
  },
  regulatoryTitle: {
    ...typo.headingSm,
    color: colors.error.dark,
    fontSize: 13,
    fontFamily: 'Inter_600SemiBold',
  },
  regulatoryRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 4,
  },
  regulatoryProductPrefix: {
    ...typo.bodySm,
    fontFamily: 'Inter_700Bold',
    color: colors.error.dark,
  },
  regulatoryText: {
    ...typo.bodySm,
    color: colors.error.dark,
    flex: 1,
    lineHeight: 18,
  },

  // ── 6. Health Profile Section ─────────────────────────────────────
  profileSectionCard: {
    backgroundColor: semantic.surfaceRaised,
    borderRadius: borderRadius.lg,
    padding: spacing.base,
    borderWidth: 1,
    borderColor: colors.neutral[200],
    marginBottom: spacing.base,
    ...elevation.sm,
  },
  profileHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  profileHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  profileTitle: {
    ...typo.headingSm,
    color: semantic.textPrimary,
  },
  sessionPill: {
    backgroundColor: colors.primary[50],
    borderWidth: 1,
    borderColor: colors.primary[200],
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
    borderRadius: borderRadius.full,
  },
  sessionPillText: {
    ...typo.caption,
    fontSize: 10,
    fontFamily: 'Inter_600SemiBold',
    color: colors.primary[700],
  },
  profileSubtitle: {
    ...typo.bodySm,
    color: semantic.textSecondary,
    fontSize: 12,
    lineHeight: 16,
    marginBottom: spacing.sm,
  },
  chipScroll: {
    gap: spacing.xs,
    paddingBottom: spacing.sm,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs + 2,
    borderRadius: borderRadius.full,
    backgroundColor: colors.neutral[100],
    borderWidth: 1,
    borderColor: colors.neutral[200],
  },
  chipSelected: {
    backgroundColor: colors.primary[600],
    borderColor: colors.primary[600],
  },
  chipText: {
    ...typo.labelSm,
    color: colors.neutral[700],
  },
  chipTextSelected: {
    color: '#FFFFFF',
    fontFamily: 'Inter_600SemiBold',
  },
  profileFindingsContainer: {
    marginTop: spacing.xs,
    gap: spacing.xs,
  },
  conditionSubhead: {
    ...typo.labelSm,
    color: semantic.textSecondary,
    fontSize: 11,
    fontFamily: 'Inter_600SemiBold',
  },
  profileProductsGrid: {
    gap: spacing.xs,
    marginTop: 2,
  },
  conditionProductCard: {
    backgroundColor: colors.neutral[50],
    borderRadius: borderRadius.md,
    padding: spacing.sm,
    borderWidth: 1,
    borderColor: colors.neutral[200],
    gap: 3,
  },
  conditionCardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  conditionProductName: {
    ...typo.labelMd,
    color: semantic.textPrimary,
    fontFamily: 'Inter_600SemiBold',
    fontSize: 12,
    flex: 1,
  },
  conditionStatusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: borderRadius.full,
  },
  conditionStatusText: {
    ...typo.caption,
    fontSize: 10,
    fontFamily: 'Inter_600SemiBold',
  },
  conditionCleanText: {
    ...typo.bodySm,
    color: colors.success.dark,
    fontSize: 11,
    marginTop: 1,
  },
  conditionAlertText: {
    ...typo.bodySm,
    color: colors.warning.dark,
    fontSize: 11,
    lineHeight: 16,
  },
  generalLensNote: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    backgroundColor: colors.neutral[50],
    padding: spacing.sm,
    borderRadius: borderRadius.md,
    marginTop: 2,
  },
  generalLensNoteText: {
    ...typo.bodySm,
    color: semantic.textTertiary,
    fontSize: 11,
    flex: 1,
    lineHeight: 16,
  },

  // ── 7. Detailed Section (Collapsible) ─────────────────────────────
  expandActionContainer: {
    marginBottom: spacing.base,
  },
  detailedSectionContainer: {
    gap: spacing.lg,
    marginBottom: spacing.lg,
  },
  detailedSectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingBottom: spacing.xs,
    borderBottomWidth: 1,
    borderBottomColor: colors.neutral[200],
  },
  detailedSectionTitle: {
    ...typo.headingSm,
    color: semantic.textPrimary,
  },
  productsSection: {
    gap: spacing.md,
  },

  // ── Disclaimer ────────────────────────────────────────────────────
  disclaimerContainer: {
    backgroundColor: colors.neutral[100],
    borderRadius: borderRadius.md,
    padding: spacing.base,
    marginBottom: spacing.lg,
  },
  disclaimerRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.sm,
  },
  disclaimerText: {
    ...typo.caption,
    color: semantic.textTertiary,
    flex: 1,
    lineHeight: 16,
    fontSize: 11,
  },

  // ── Actions ───────────────────────────────────────────────────────
  actionsContainer: {
    gap: spacing.sm,
  },
});

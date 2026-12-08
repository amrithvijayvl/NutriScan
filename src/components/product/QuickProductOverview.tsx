/**
 * NutriScan — Visual-First Product Overview Components
 *
 * Implements the redesigned visual-first Single Product Details view:
 * 1. Product image, name, and brand
 * 2. General NutriScan score with a compact visual score indicator
 * 3. Important safety and nutritional alerts (always visible in default view)
 * 4. Maximum 4–5 key nutritional highlights using icons, values, and visual level indicators
 * 5. Maximum 2–3 important findings
 * 6. Health Profile summary when a profile is selected
 */
import React from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import type { EvaluationResult, HealthProfile } from '../../engine/types';
import type { Product } from '../../services/openFoodFacts';
import { colors, semantic } from '../../theme/colors';
import { borderRadius, elevation, spacing } from '../../theme/spacing';
import { typography as typo } from '../../theme/typography';
import {
  Button,
  ProductScoreIndicator,
  NutrientIndicator,
  FindingRow,
  HealthAlertBadge,
  ProfileSelector,
  HEALTH_PROFILE_OPTIONS,
  DataSourceIndicator,
} from '../ui';

interface QuickProductOverviewProps {
  product: Product;
  evaluation: EvaluationResult | null;
}

// ── 1 & 2. Product Identity & Compact Visual Score Indicator ─────────

export function ProductQuickOverview({ product, evaluation }: QuickProductOverviewProps): React.JSX.Element {
  return (
    <View style={styles.overviewContainer}>
      {/* Product Image, Name, Brand */}
      <View style={styles.identityCard}>
        <View style={styles.imageFrame}>
          {product.imageUrl ? (
            <Image source={{ uri: product.imageUrl }} style={styles.image} resizeMode="contain" />
          ) : (
            <Ionicons name="fast-food-outline" size={32} color={colors.neutral[400]} />
          )}
        </View>
        <View style={styles.identityDetails}>
          <DataSourceIndicator
            dataSource={product.sourceMetadata?.dataSource ?? evaluation?.dataSource}
            ingredientsConfidence={product.sourceMetadata?.ingredientsConfidence}
            nutritionConfidence={product.sourceMetadata?.nutritionConfidence}
            compact
          />
          {product.brand ? (
            <Text style={styles.brandText} numberOfLines={1}>
              {product.brand}
            </Text>
          ) : null}
          <Text style={styles.nameText} numberOfLines={2}>
            {product.name ?? 'Unnamed Product'}
          </Text>
          <View style={styles.barcodeRow}>
            <Ionicons name="barcode-outline" size={13} color={colors.neutral[400]} />
            <Text style={styles.barcodeText}>{product.barcode}</Text>
          </View>
        </View>
      </View>

      {/* Compact Visual Score Indicator */}
      <View style={styles.scoreHeroCard}>
        <ProductScoreIndicator
          score={evaluation?.generalScore}
          scoreBand={evaluation?.scoreBand}
          confidence={evaluation?.dataQuality.confidence}
          size="md"
          showConfidence
        />
      </View>
    </View>
  );
}

// ── Incomplete Packaging Notice ─────────────────────────────────────

interface IncompletePackagingNoticeProps {
  product: Product;
  onScanIngredients?: () => void;
  onScanNutrition?: () => void;
}

export function IncompletePackagingNotice({
  product,
  onScanIngredients,
  onScanNutrition,
}: IncompletePackagingNoticeProps): React.JSX.Element | null {
  const hasIngredients = Boolean(product.ingredientsText && product.ingredientsText.trim());
  const hasNutrition = Boolean(
    product.nutrition &&
      (product.nutrition.energyKcal !== undefined ||
        product.nutrition.fat !== undefined ||
        product.nutrition.carbohydrates !== undefined),
  );

  if (hasIngredients && !hasNutrition) {
    return (
      <View style={styles.incompleteNoticeCard} testID="incomplete-ingredients-only-notice">
        <View style={styles.incompleteHeader}>
          <Ionicons name="information-circle" size={18} color={colors.primary[600]} />
          <Text style={styles.incompleteTitle}>Incomplete Nutritional Data</Text>
        </View>
        <Text style={styles.incompleteText}>
          Ingredient analysis is available, but complete nutritional evaluation requires the nutrition label.
        </Text>
        {onScanNutrition && (
          <View style={styles.incompleteActionWrapper}>
            <Button
              title="Scan Nutrition Label"
              onPress={onScanNutrition}
              variant="secondary"
              icon="nutrition-outline"
            />
          </View>
        )}
      </View>
    );
  }

  if (!hasIngredients && hasNutrition) {
    return (
      <View style={styles.incompleteNoticeCard} testID="incomplete-nutrition-only-notice">
        <View style={styles.incompleteHeader}>
          <Ionicons name="information-circle" size={18} color={colors.primary[600]} />
          <Text style={styles.incompleteTitle}>Incomplete Ingredients Data</Text>
        </View>
        <Text style={styles.incompleteText}>
          Nutritional analysis is available, but allergen and additive screening requires the ingredients list.
        </Text>
        {onScanIngredients && (
          <View style={styles.incompleteActionWrapper}>
            <Button
              title="Scan Ingredients"
              onPress={onScanIngredients}
              variant="secondary"
              icon="camera-outline"
            />
          </View>
        )}
      </View>
    );
  }

  return null;
}

// ── 3. Important Safety & Nutritional Alerts ────────────────────────

export function CriticalAlerts({ evaluation }: { evaluation: EvaluationResult }): React.JSX.Element | null {
  // Collect regulatory alerts
  const regulatory = evaluation.regulatoryAlerts;

  // Collect severe nutritional warnings (e.g., severe high sugar, high sodium, or PHO)
  const severeNutritional = evaluation.topNegativeReasons.filter(
    (reason) => reason.severity === 'high' && (reason.category === 'nutrition' || reason.category === 'ingredient'),
  );

  if (regulatory.length === 0 && severeNutritional.length === 0) {
    return null;
  }

  return (
    <View style={styles.alertsContainer}>
      <View style={styles.alertsHeader}>
        <Ionicons name="warning-outline" size={18} color={colors.error.dark} />
        <Text style={styles.alertsTitle}>Important Safety & Nutritional Alerts</Text>
      </View>

      {/* Regulatory Alerts */}
      {regulatory.slice(0, 2).map((alert, index) => (
        <HealthAlertBadge
          key={`reg-${index}`}
          type="regulatory"
          badgeLabel={alert.regulatoryStatus}
          message={alert.explanation}
          supportingDetail={`Rule ${alert.ruleId} • Jurisdiction: ${alert.jurisdiction ?? 'International'}`}
        />
      ))}

      {/* Severe Nutritional Alerts */}
      {severeNutritional.slice(0, 2).map((item, index) => (
        <HealthAlertBadge
          key={`nut-${index}`}
          type="nutritional"
          badgeLabel="CONCERN"
          message={item.explanation}
          supportingDetail={`Severity: HIGH • Observed value: ${item.observedValue ?? 'Exceeds threshold'}`}
        />
      ))}
    </View>
  );
}

// ── 4. Key Nutritional Highlights (Maximum 4–5) ──────────────────────

type HighlightDefinition = {
  key: string;
  label: string;
  icon: keyof typeof Ionicons.glyphMap;
  unit: string;
  scaleMax: number;
  scaleLabel: string;
  getValue: (product: Product) => number | undefined;
};

const HIGHLIGHTS: readonly HighlightDefinition[] = [
  {
    key: 'sugars',
    label: 'Sugar',
    icon: 'cube-outline',
    unit: 'g',
    scaleMax: 50,
    scaleLabel: '0–50 g',
    getValue: (p) => p.nutrition?.sugars,
  },
  {
    key: 'saturatedFat',
    label: 'Saturated Fat',
    icon: 'water-outline',
    unit: 'g',
    scaleMax: 25,
    scaleLabel: '0–25 g',
    getValue: (p) => p.nutrition?.saturatedFat,
  },
  {
    key: 'sodium',
    label: 'Sodium',
    icon: 'flask-outline',
    unit: 'mg',
    scaleMax: 1200,
    scaleLabel: '0–1200 mg',
    getValue: (p) =>
      p.nutrition?.sodium !== undefined
        ? p.nutrition.sodium * 1000
        : p.nutrition?.salt !== undefined
        ? p.nutrition.salt * 400
        : undefined,
  },
  {
    key: 'fiber',
    label: 'Dietary Fibre',
    icon: 'leaf-outline',
    unit: 'g',
    scaleMax: 10,
    scaleLabel: '0–10 g',
    getValue: (p) => p.nutrition?.fiber,
  },
  {
    key: 'protein',
    label: 'Protein',
    icon: 'fitness-outline',
    unit: 'g',
    scaleMax: 20,
    scaleLabel: '0–20 g',
    getValue: (p) => p.nutrition?.protein,
  },
];

function getHighlightStatus(
  evaluation: EvaluationResult | null,
  key: string,
  value: number | undefined,
) {
  if (value === undefined || value === null) {
    return {
      label: 'Unavailable',
      color: colors.neutral[400],
      background: colors.neutral[100],
    };
  }

  const contribution = evaluation?.contributions.find((c) => c.triggeringField === key);

  if (key === 'fiber') {
    if (value >= 6.0) return { label: 'High Fibre', color: colors.success.dark, background: colors.success.light };
    if (value >= 3.0) return { label: 'Source of Fibre', color: colors.primary[700], background: colors.primary[100] };
    return { label: 'Low', color: colors.warning.dark, background: colors.warning.light };
  }

  if (key === 'protein') {
    if (value >= 10.0) return { label: 'High Protein', color: colors.success.dark, background: colors.success.light };
    if (value >= 5.0) return { label: 'Moderate', color: colors.primary[700], background: colors.primary[100] };
    return { label: 'Low', color: colors.neutral[600], background: colors.neutral[100] };
  }

  // Sugar, Saturated Fat, Sodium
  if (contribution && contribution.scoreImpact < 0) {
    const isHigh = contribution.severity === 'high';
    return {
      label: isHigh ? 'High' : 'Moderate',
      color: isHigh ? colors.error.dark : colors.warning.dark,
      background: isHigh ? colors.error.light : colors.warning.light,
    };
  }

  return {
    label: 'Low',
    color: colors.success.dark,
    background: colors.success.light,
  };
}

export function NutrientHighlights({ product, evaluation }: QuickProductOverviewProps): React.JSX.Element {
  return (
    <View style={styles.sectionCard}>
      <View style={styles.sectionHeaderRow}>
        <View style={styles.sectionTitleWithIcon}>
          <Ionicons name="nutrition-outline" size={17} color={colors.primary[600]} />
          <Text style={styles.sectionTitle}>Key Nutritional Highlights</Text>
        </View>
        <Text style={styles.sectionSubtitle}>per 100g / 100ml</Text>
      </View>

      <View style={styles.highlightsList}>
        {HIGHLIGHTS.map((item) => {
          const value = item.getValue(product);
          const status = getHighlightStatus(evaluation, item.key, value);

          return (
            <NutrientIndicator
              key={item.key}
              label={item.label}
              icon={item.icon}
              value={value}
              unit={item.unit}
              scaleMax={item.scaleMax}
              scaleLabel={item.scaleLabel}
              statusLabel={status.label}
              statusColor={status.color}
              statusBackground={status.background}
            />
          );
        })}
      </View>
    </View>
  );
}

// ── 5. Maximum 2–3 Important Findings ────────────────────────────────

export function KeyFindings({ evaluation }: { evaluation: EvaluationResult }): React.JSX.Element | null {
  const candidates = [...evaluation.topNegativeReasons, ...evaluation.topPositiveReasons];

  const seen = new Set<string>();
  const findings: typeof candidates = [];

  for (const item of candidates) {
    const key = item.explanation.toLowerCase().slice(0, 20);
    if (!seen.has(key)) {
      seen.add(key);
      findings.push(item);
    }
    if (findings.length >= 3) break;
  }

  if (findings.length === 0) return null;

  return (
    <View style={styles.sectionCard}>
      <View style={styles.sectionHeaderRow}>
        <View style={styles.sectionTitleWithIcon}>
          <Ionicons name="sparkles-outline" size={17} color={colors.primary[600]} />
          <Text style={styles.sectionTitle}>Key Findings</Text>
        </View>
        <Text style={styles.sectionSubtitle}>{findings.length} Highlights</Text>
      </View>

      <View style={styles.findingsList}>
        {findings.map((finding, index) => {
          const isPositive = finding.scoreImpact > 0;
          return (
            <FindingRow
              key={`${finding.ruleId}-${index}`}
              positive={isPositive}
              explanation={finding.explanation}
              category={finding.category}
            />
          );
        })}
      </View>
    </View>
  );
}

// ── 6. Health Profile Summary (When Profile Selected) ────────────────

interface HealthProfileSummaryProps {
  activeProfile: HealthProfile;
  onSelectProfile: (profile: HealthProfile) => void;
  evaluation: EvaluationResult | null;
}

export function HealthProfileSummary({
  activeProfile,
  onSelectProfile,
  evaluation,
}: HealthProfileSummaryProps): React.JSX.Element {
  const findings = evaluation?.profileFindings ?? [];
  const selectedOption =
    HEALTH_PROFILE_OPTIONS.find((p) => p.key === activeProfile) ?? HEALTH_PROFILE_OPTIONS[0]!;

  return (
    <View style={styles.sectionCard}>
      <View style={styles.sectionHeaderRow}>
        <View style={styles.sectionTitleWithIcon}>
          <Ionicons name="person-circle-outline" size={18} color={colors.primary[600]} />
          <Text style={styles.sectionTitle}>Health Profile Lens</Text>
        </View>
        <View style={styles.sessionBadge}>
          <Text style={styles.sessionBadgeText}>SESSION ONLY</Text>
        </View>
      </View>

      <Text style={styles.profileDescription}>
        Screen this product against specific dietary conditions. Does not modify the general score.
      </Text>

      {/* Horizontal profile chip selector */}
      <ProfileSelector
        activeProfile={activeProfile}
        onSelectProfile={onSelectProfile}
      />

      {/* Profile findings summary when activeProfile !== 'general' */}
      {activeProfile !== 'general' ? (
        <View style={styles.profileResultCard}>
          <View style={styles.profileResultHeader}>
            <Text style={styles.profileResultTitle}>
              Screening for {selectedOption.label}
            </Text>
            {findings.length === 0 ? (
              <View style={[styles.profileBadge, { backgroundColor: colors.success.light }]}>
                <Ionicons name="checkmark-circle" size={13} color={colors.success.dark} />
                <Text style={[styles.profileBadgeText, { color: colors.success.dark }]}>Compatible</Text>
              </View>
            ) : (
              <View style={[styles.profileBadge, { backgroundColor: colors.warning.light }]}>
                <Ionicons name="alert-circle" size={13} color={colors.warning.dark} />
                <Text style={[styles.profileBadgeText, { color: colors.warning.dark }]}>
                  {findings.length} Concern{findings.length > 1 ? 's' : ''}
                </Text>
              </View>
            )}
          </View>

          {findings.length === 0 ? (
            <Text style={styles.profileCleanText}>
              No specific risk alerts triggered under the {selectedOption.label} screening lens.
            </Text>
          ) : (
            findings.slice(0, 2).map((finding, idx) => (
              <View key={idx} style={styles.profileFindingRow}>
                <View style={styles.profileFindingBullet} />
                <Text style={styles.profileFindingText}>
                  [{finding.severity.toUpperCase()}] {finding.explanation}
                </Text>
              </View>
            ))
          )}

          <Text style={styles.profileDisclaimer}>
            Informational screening only • Does not substitute personalized clinical guidance.
          </Text>
        </View>
      ) : (
        <View style={styles.generalProfileNote}>
          <Ionicons name="information-circle-outline" size={15} color={colors.neutral[500]} />
          <Text style={styles.generalProfileNoteText}>
            General profile active. Tap Diabetes, Blood Pressure, or other lenses above to screen for conditions.
          </Text>
        </View>
      )}
    </View>
  );
}

// ── Styles ──────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  overviewContainer: {
    gap: spacing.md,
    marginBottom: spacing.base,
  },

  // ── Identity Card ─────────────────────────────────────────────────
  identityCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    backgroundColor: semantic.surfaceRaised,
    padding: spacing.base,
    borderRadius: borderRadius.lg,
    borderWidth: 1,
    borderColor: colors.neutral[200],
    ...elevation.sm,
  },
  imageFrame: {
    width: 80,
    height: 80,
    borderRadius: borderRadius.md,
    backgroundColor: colors.neutral[100],
    justifyContent: 'center',
    alignItems: 'center',
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: colors.neutral[200],
  },
  image: {
    width: '100%',
    height: '100%',
    backgroundColor: colors.neutral[0],
  },
  identityDetails: {
    flex: 1,
    gap: 3,
  },
  brandText: {
    ...typo.labelSm,
    color: colors.primary[700],
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  nameText: {
    ...typo.headingMd,
    color: semantic.textPrimary,
    lineHeight: 22,
  },
  barcodeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    marginTop: 2,
  },
  barcodeText: {
    ...typo.bodySm,
    color: semantic.textTertiary,
    fontFamily: 'monospace',
    fontSize: 12,
  },

  // ── Compact Visual Score Hero Card ────────────────────────────────
  scoreHeroCard: {
    backgroundColor: semantic.surfaceRaised,
    padding: spacing.base,
    borderRadius: borderRadius.lg,
    borderWidth: 1,
    borderColor: colors.neutral[200],
    ...elevation.sm,
  },

  // ── Safety & Nutritional Alerts ───────────────────────────────────
  alertsContainer: {
    backgroundColor: colors.error.light,
    borderWidth: 1.5,
    borderColor: '#FECACA',
    borderRadius: borderRadius.lg,
    padding: spacing.base,
    marginBottom: spacing.base,
    gap: spacing.xs,
  },
  alertsHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    marginBottom: spacing.xs,
  },
  alertsTitle: {
    ...typo.headingSm,
    color: colors.error.dark,
    fontSize: 14,
    fontFamily: 'Inter_600SemiBold',
  },

  // ── Common Section Card ───────────────────────────────────────────
  sectionCard: {
    backgroundColor: semantic.surfaceRaised,
    borderWidth: 1,
    borderColor: colors.neutral[200],
    borderRadius: borderRadius.lg,
    padding: spacing.base,
    marginBottom: spacing.base,
    ...elevation.sm,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  sectionTitleWithIcon: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  sectionTitle: {
    ...typo.headingSm,
    color: semantic.textPrimary,
  },
  sectionSubtitle: {
    ...typo.caption,
    color: semantic.textTertiary,
    fontSize: 11,
  },

  // ── Highlights List ───────────────────────────────────────────────
  highlightsList: {
    gap: 0,
  },

  // ── Findings List ─────────────────────────────────────────────────
  findingsList: {
    gap: spacing.sm,
  },

  // ── Health Profile Lens ───────────────────────────────────────────
  sessionBadge: {
    backgroundColor: colors.primary[50],
    borderWidth: 1,
    borderColor: colors.primary[200],
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
    borderRadius: borderRadius.full,
  },
  sessionBadgeText: {
    ...typo.caption,
    fontSize: 10,
    fontFamily: 'Inter_600SemiBold',
    color: colors.primary[700],
    letterSpacing: 0.5,
  },
  profileDescription: {
    ...typo.bodySm,
    color: semantic.textSecondary,
    lineHeight: 18,
    marginBottom: spacing.sm,
  },
  profileResultCard: {
    backgroundColor: colors.neutral[50],
    borderRadius: borderRadius.md,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.neutral[200],
    marginTop: spacing.xs,
    gap: spacing.xs,
  },
  profileResultHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  profileResultTitle: {
    ...typo.labelMd,
    color: semantic.textPrimary,
    fontFamily: 'Inter_600SemiBold',
  },
  profileBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
    borderRadius: borderRadius.full,
  },
  profileBadgeText: {
    ...typo.caption,
    fontFamily: 'Inter_600SemiBold',
    fontSize: 11,
  },
  profileCleanText: {
    ...typo.bodySm,
    color: colors.success.dark,
    lineHeight: 18,
  },
  profileFindingRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.xs,
  },
  profileFindingBullet: {
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.warning.dark,
    marginTop: 6,
  },
  profileFindingText: {
    ...typo.bodySm,
    color: colors.warning.dark,
    lineHeight: 18,
    flex: 1,
  },
  profileDisclaimer: {
    ...typo.caption,
    color: semantic.textTertiary,
    fontSize: 10,
    marginTop: 2,
  },
  generalProfileNote: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    backgroundColor: colors.neutral[50],
    padding: spacing.sm,
    borderRadius: borderRadius.md,
    marginTop: spacing.xs,
  },
  generalProfileNoteText: {
    ...typo.bodySm,
    color: semantic.textTertiary,
    fontSize: 11,
    flex: 1,
    lineHeight: 16,
  },
  incompleteNoticeCard: {
    backgroundColor: '#EFF6FF',
    borderWidth: 1,
    borderColor: '#BFDBFE',
    borderRadius: borderRadius.lg,
    padding: spacing.md,
    marginBottom: spacing.base,
    gap: spacing.xs,
  },
  incompleteHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  incompleteTitle: {
    ...typo.headingSm,
    color: colors.primary[900],
    fontSize: 14,
  },
  incompleteText: {
    ...typo.bodySm,
    color: colors.primary[800],
    lineHeight: 20,
    fontSize: 12,
  },
  incompleteActionWrapper: {
    alignSelf: 'flex-start',
    marginTop: 4,
  },
});

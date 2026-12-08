/**
 * NutriScan — Nutrition Data Review & Correction Component
 *
 * Allows users to review, edit, and confirm scanned nutritional facts:
 *  - Per 100g / Per serving basis toggle
 *  - Serving size input and verified normalization
 *  - Missing field warnings (never treats empty as zero)
 *  - Numeric input validation
 *  - "Confirm Nutrition" button
 */
import React, { useState, useMemo, useCallback } from 'react';
import {
  View,
  Text,
  TextInput,
  StyleSheet,
  TouchableOpacity,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Button } from '../ui/Button';
import { OCRConfidenceIndicator } from './OCRConfidenceIndicator';
import { normalizeTo100g } from '../../services/ocr/nutritionOcrParser';
import type { NutritionInfo } from '../../services/openFoodFacts/types';
import type {
  NutritionBasis,
  OCRConfidenceLevel,
} from '../../services/ocr/types';
import { colors } from '../../theme/colors';
import { fontFamily, fontSize } from '../../theme/typography';
import { spacing, borderRadius } from '../../theme/spacing';

interface NutritionDataReviewProps {
  readonly initialValues: NutritionInfo;
  readonly initialBasis?: NutritionBasis;
  readonly initialServingSize?: string;
  readonly initialServingWeightGrams?: number;
  readonly initialConfidence?: number;
  readonly onConfirm: (
    values: NutritionInfo,
    basis: NutritionBasis,
    meta: {
      servingSize?: string;
      servingWeightGrams?: number;
      isNormalized: boolean;
      isComparable: boolean;
    },
  ) => void;
  readonly onRetake?: () => void;
}

interface NutrientFieldDef {
  key: keyof NutritionInfo;
  label: string;
  unit: string;
  isCore: boolean;
}

const NUTRIENT_FIELDS: NutrientFieldDef[] = [
  { key: 'energyKcal', label: 'Energy / Calories', unit: 'kcal', isCore: true },
  { key: 'fat', label: 'Total Fat', unit: 'g', isCore: true },
  { key: 'saturatedFat', label: 'Saturated Fat', unit: 'g', isCore: true },
  { key: 'transFat', label: 'Trans Fat', unit: 'g', isCore: false },
  { key: 'carbohydrates', label: 'Carbohydrates', unit: 'g', isCore: true },
  { key: 'sugars', label: 'Total Sugars', unit: 'g', isCore: true },
  { key: 'addedSugars', label: 'Added Sugars', unit: 'g', isCore: false },
  { key: 'protein', label: 'Protein', unit: 'g', isCore: true },
  { key: 'fiber', label: 'Dietary Fibre', unit: 'g', isCore: false },
  { key: 'salt', label: 'Salt', unit: 'g', isCore: true },
  { key: 'sodium', label: 'Sodium (derived/declared)', unit: 'g', isCore: false },
];

export function NutritionDataReview({
  initialValues,
  initialBasis = 'per_100g',
  initialServingSize = '',
  initialServingWeightGrams,
  initialConfidence = 85,
  onConfirm,
  onRetake,
}: NutritionDataReviewProps): React.JSX.Element {
  const [basis, setBasis] = useState<NutritionBasis>(initialBasis);
  const [servingSize, setServingSize] = useState(initialServingSize);
  const [servingWeightText, setServingWeightText] = useState(
    initialServingWeightGrams ? String(initialServingWeightGrams) : '',
  );

  // Form string state for each nutrient field
  const [fieldStrings, setFieldStrings] = useState<Record<string, string>>(() => {
    const map: Record<string, string> = {};
    for (const def of NUTRIENT_FIELDS) {
      const val = initialValues[def.key];
      map[def.key] = val !== undefined ? String(val) : '';
    }
    return map;
  });

  const parsedNumericValues = useMemo<NutritionInfo>(() => {
    const result: Record<string, number | undefined> = {};
    for (const def of NUTRIENT_FIELDS) {
      const str = fieldStrings[def.key]?.trim();
      if (str !== undefined && str.length > 0) {
        const num = parseFloat(str.replace(',', '.'));
        if (!isNaN(num) && num >= 0) {
          result[def.key] = num;
        }
      }
    }
    return result as NutritionInfo;
  }, [fieldStrings]);

  const servingWeightGrams = useMemo(() => {
    const parsed = parseFloat(servingWeightText.replace(',', '.'));
    return !isNaN(parsed) && parsed > 0 ? parsed : undefined;
  }, [servingWeightText]);

  // Normalization preview
  const normalizedData = useMemo(() => {
    if (basis === 'per_serving' && servingWeightGrams) {
      return normalizeTo100g(parsedNumericValues, servingWeightGrams);
    }
    return {
      normalized: parsedNumericValues,
      isNormalized: false,
      isComparable: basis === 'per_100g' || basis === 'per_100ml',
    };
  }, [basis, parsedNumericValues, servingWeightGrams]);

  // Calculate missing core nutrients
  const missingCoreCount = useMemo(() => {
    return NUTRIENT_FIELDS.filter((f) => f.isCore && parsedNumericValues[f.key] === undefined)
      .length;
  }, [parsedNumericValues]);

  // Dynamic confidence score
  const confidence = useMemo(() => {
    const coreCount = NUTRIENT_FIELDS.filter((f) => f.isCore).length;
    const presentCore = coreCount - missingCoreCount;
    return Math.round((presentCore / coreCount) * initialConfidence);
  }, [missingCoreCount, initialConfidence]);

  const confidenceLevel: OCRConfidenceLevel =
    confidence >= 80 ? 'high' : confidence >= 60 ? 'medium' : 'low';

  const handleFieldChange = (key: string, val: string) => {
    setFieldStrings((prev) => ({ ...prev, [key]: val }));
  };

  const handleConfirm = useCallback(() => {
    onConfirm(
      normalizedData.normalized,
      basis,
      {
        servingSize: servingSize.trim() || undefined,
        servingWeightGrams,
        isNormalized: normalizedData.isNormalized,
        isComparable: normalizedData.isComparable,
      },
    );
  }, [normalizedData, basis, servingSize, servingWeightGrams, onConfirm]);

  return (
    <View style={styles.container} testID="nutrition-data-review">
      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>Review Nutrition Facts</Text>
        <Text style={styles.sectionSubtitle}>
          Review and verify extracted nutritional figures from the packaging. Empty values are treated as missing, not zero.
        </Text>
      </View>

      <OCRConfidenceIndicator confidence={confidence} level={confidenceLevel} />

      {/* Basis Selector: Per 100g vs Per Serving */}
      <View style={styles.basisContainer}>
        <Text style={styles.basisLabel}>Nutrition Basis Declared on Packaging:</Text>
        <View style={styles.basisSegmentedControl}>
          <TouchableOpacity
            style={[styles.basisTab, basis === 'per_100g' && styles.basisTabActive]}
            onPress={() => setBasis('per_100g')}
            testID="basis-tab-100g"
          >
            <Text
              style={[styles.basisTabText, basis === 'per_100g' && styles.basisTabTextActive]}
            >
              Per 100g
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.basisTab, basis === 'per_100ml' && styles.basisTabActive]}
            onPress={() => setBasis('per_100ml')}
            testID="basis-tab-100ml"
          >
            <Text
              style={[styles.basisTabText, basis === 'per_100ml' && styles.basisTabTextActive]}
            >
              Per 100ml
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.basisTab, basis === 'per_serving' && styles.basisTabActive]}
            onPress={() => setBasis('per_serving')}
            testID="basis-tab-serving"
          >
            <Text
              style={[styles.basisTabText, basis === 'per_serving' && styles.basisTabTextActive]}
            >
              Per Serving
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Serving Size configuration if per-serving */}
      {basis === 'per_serving' && (
        <View style={styles.servingPanel} testID="serving-size-panel">
          <View style={styles.servingHeader}>
            <Ionicons name="scale-outline" size={16} color={colors.primary[600]} />
            <Text style={styles.servingTitle}>Serving Size Verification</Text>
          </View>
          <Text style={styles.servingHelp}>
            To calculate a comparable General Score, enter the verified weight of one serving in grams.
          </Text>

          <View style={styles.servingInputsRow}>
            <View style={styles.servingInputGroup}>
              <Text style={styles.inputMiniLabel}>Serving Label</Text>
              <TextInput
                style={styles.servingTextInput}
                value={servingSize}
                onChangeText={setServingSize}
                placeholder="e.g. 1 bar (30g)"
                placeholderTextColor={colors.neutral[400]}
              />
            </View>

            <View style={[styles.servingInputGroup, { maxWidth: 120 }]}>
              <Text style={styles.inputMiniLabel}>Weight (g)</Text>
              <TextInput
                style={styles.servingTextInput}
                value={servingWeightText}
                onChangeText={setServingWeightText}
                keyboardType="decimal-pad"
                placeholder="30"
                placeholderTextColor={colors.neutral[400]}
              />
            </View>
          </View>

          {normalizedData.isNormalized ? (
            <View style={styles.normalizedPill}>
              <Ionicons name="checkmark-circle-outline" size={14} color={colors.success.dark} />
              <Text style={styles.normalizedText}>
                Values will be automatically normalized to per 100g for comparison.
              </Text>
            </View>
          ) : (
            <View style={styles.unnormalizedPill}>
              <Ionicons name="alert-circle-outline" size={14} color={colors.warning.dark} />
              <Text style={styles.unnormalizedText}>
                Without verified gram weight, values remain per-serving and are marked not comparable.
              </Text>
            </View>
          )}
        </View>
      )}

      {/* Missing field warning */}
      {missingCoreCount > 0 && (
        <View style={styles.missingNotice}>
          <Ionicons name="information-circle-outline" size={16} color={colors.neutral[600]} />
          <Text style={styles.missingNoticeText}>
            {missingCoreCount} core field(s) currently empty. NutriScan never assumes missing nutrients are zero.
          </Text>
        </View>
      )}

      {/* Nutrient fields list */}
      <View style={styles.fieldsList}>
        {NUTRIENT_FIELDS.map((field) => {
          const val = fieldStrings[field.key];
          const isFilled = val !== undefined && val.trim().length > 0;

          return (
            <View key={field.key} style={styles.nutrientRow}>
              <View style={styles.nutrientLabelCol}>
                <Text style={styles.nutrientLabel}>{field.label}</Text>
                {field.isCore && <Text style={styles.coreTag}>Required</Text>}
              </View>

              <View style={styles.nutrientInputWrapper}>
                <TextInput
                  style={[styles.nutrientInput, isFilled && styles.nutrientInputFilled]}
                  value={val}
                  onChangeText={(t) => handleFieldChange(field.key, t)}
                  keyboardType="decimal-pad"
                  placeholder="—"
                  placeholderTextColor={colors.neutral[400]}
                  testID={`nutrient-input-${field.key}`}
                />
                <Text style={styles.unitBadge}>{field.unit}</Text>
              </View>
            </View>
          );
        })}
      </View>

      {/* Actions */}
      <View style={styles.actionsContainer}>
        <Button
          title="Confirm Nutrition Data"
          onPress={handleConfirm}
          variant="primary"
          icon="checkmark-outline"
          fullWidth
          testID="confirm-nutrition-button"
        />

        {onRetake && (
          <TouchableOpacity style={styles.retakeButton} onPress={onRetake}>
            <Ionicons name="refresh-outline" size={16} color={colors.primary[600]} />
            <Text style={styles.retakeButtonText}>Retake Photo</Text>
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: spacing.md,
    backgroundColor: '#FFFFFF',
    borderRadius: borderRadius.lg,
    borderWidth: 1,
    borderColor: colors.neutral[200],
    gap: spacing.sm,
  },
  sectionHeader: {
    gap: 4,
  },
  sectionTitle: {
    fontFamily: fontFamily.bold,
    fontSize: fontSize.md,
    color: colors.neutral[900],
  },
  sectionSubtitle: {
    fontFamily: fontFamily.regular,
    fontSize: fontSize.xs,
    color: colors.neutral[600],
    lineHeight: 18,
  },
  basisContainer: {
    gap: spacing.xs,
    marginTop: 4,
  },
  basisLabel: {
    fontFamily: fontFamily.medium,
    fontSize: fontSize.xs,
    color: colors.neutral[700],
  },
  basisSegmentedControl: {
    flexDirection: 'row',
    backgroundColor: colors.neutral[100],
    borderRadius: borderRadius.md,
    padding: 3,
  },
  basisTab: {
    flex: 1,
    paddingVertical: spacing.xs,
    alignItems: 'center',
    borderRadius: borderRadius.sm,
  },
  basisTabActive: {
    backgroundColor: '#FFFFFF',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 1,
    elevation: 1,
  },
  basisTabText: {
    fontFamily: fontFamily.medium,
    fontSize: fontSize.xs,
    color: colors.neutral[600],
  },
  basisTabTextActive: {
    color: colors.primary[700],
    fontFamily: fontFamily.semiBold,
  },
  servingPanel: {
    backgroundColor: colors.primary[50],
    borderRadius: borderRadius.md,
    padding: spacing.sm,
    gap: spacing.xs,
    borderWidth: 1,
    borderColor: colors.primary[200],
  },
  servingHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  servingTitle: {
    fontFamily: fontFamily.semiBold,
    fontSize: fontSize.xs,
    color: colors.primary[900],
  },
  servingHelp: {
    fontFamily: fontFamily.regular,
    fontSize: 11,
    color: colors.primary[800],
    lineHeight: 16,
  },
  servingInputsRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginTop: 4,
  },
  servingInputGroup: {
    flex: 1,
    gap: 2,
  },
  inputMiniLabel: {
    fontFamily: fontFamily.medium,
    fontSize: 10,
    color: colors.neutral[600],
  },
  servingTextInput: {
    backgroundColor: '#FFFFFF',
    borderRadius: borderRadius.sm,
    borderWidth: 1,
    borderColor: colors.neutral[300],
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
    fontSize: fontSize.xs,
    fontFamily: fontFamily.regular,
    color: colors.neutral[900],
  },
  normalizedPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 2,
  },
  normalizedText: {
    fontFamily: fontFamily.medium,
    fontSize: 11,
    color: colors.success.dark,
  },
  unnormalizedPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 2,
  },
  unnormalizedText: {
    fontFamily: fontFamily.medium,
    fontSize: 11,
    color: colors.warning.dark,
  },
  missingNotice: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.neutral[100],
    padding: spacing.xs,
    borderRadius: borderRadius.sm,
  },
  missingNoticeText: {
    fontFamily: fontFamily.regular,
    fontSize: 11,
    color: colors.neutral[600],
  },
  fieldsList: {
    gap: 6,
    marginTop: 4,
  },
  nutrientRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 4,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.neutral[200],
  },
  nutrientLabelCol: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  nutrientLabel: {
    fontFamily: fontFamily.medium,
    fontSize: fontSize.xs,
    color: colors.neutral[800],
  },
  coreTag: {
    fontSize: 9,
    fontFamily: fontFamily.semiBold,
    color: colors.primary[700],
    backgroundColor: colors.primary[50],
    paddingHorizontal: 4,
    paddingVertical: 1,
    borderRadius: 3,
  },
  nutrientInputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  nutrientInput: {
    width: 72,
    backgroundColor: colors.neutral[50],
    borderWidth: 1,
    borderColor: colors.neutral[300],
    borderRadius: borderRadius.sm,
    paddingVertical: 3,
    paddingHorizontal: 6,
    textAlign: 'right',
    fontFamily: fontFamily.regular,
    fontSize: fontSize.xs,
    color: colors.neutral[900],
  },
  nutrientInputFilled: {
    borderColor: colors.primary[400],
    backgroundColor: '#FFFFFF',
  },
  unitBadge: {
    width: 32,
    fontSize: 11,
    fontFamily: fontFamily.medium,
    color: colors.neutral[500],
  },
  actionsContainer: {
    gap: spacing.xs,
    marginTop: spacing.sm,
  },
  retakeButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    paddingVertical: 6,
  },
  retakeButtonText: {
    fontFamily: fontFamily.medium,
    fontSize: fontSize.xs,
    color: colors.primary[600],
  },
});

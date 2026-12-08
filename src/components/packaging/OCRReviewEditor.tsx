/**
 * NutriScan — Master OCR Review Editor
 *
 * Coordinates reviewing and editing extracted packaging text and nutrition values
 * before feeding into the NutriScan Rule Engine.
 */
import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { IngredientTextEditor } from './IngredientTextEditor';
import { NutritionDataReview } from './NutritionDataReview';
import { CapturedImagePreview } from './CapturedImagePreview';
import type {
  ParsedIngredientScan,
  CapturedPackagingPhoto,
  NutritionBasis,
} from '../../services/ocr/types';
import type { NutritionInfo } from '../../services/openFoodFacts/types';
import { colors } from '../../theme/colors';
import { fontFamily, fontSize } from '../../theme/typography';
import { spacing, borderRadius } from '../../theme/spacing';

export interface ConfirmedReviewData {
  ingredientsText?: string;
  parsedIngredients?: ParsedIngredientScan;
  nutrition?: NutritionInfo;
  nutritionBasis?: NutritionBasis;
  servingSize?: string;
  servingWeightGrams?: number;
  isServingNormalized?: boolean;
  isComparable?: boolean;
}

interface OCRReviewEditorProps {
  readonly mode: 'ingredients' | 'nutrition' | 'both';
  readonly initialIngredientsText?: string;
  readonly initialNutrition?: NutritionInfo;
  readonly initialNutritionBasis?: NutritionBasis;
  readonly initialServingSize?: string;
  readonly initialServingWeightGrams?: number;
  readonly photos?: readonly CapturedPackagingPhoto[];
  readonly onComplete: (data: ConfirmedReviewData) => void;
  readonly onRetake?: (section: 'ingredients' | 'nutrition') => void;
  readonly onCancel?: () => void;
}

export function OCRReviewEditor({
  mode,
  initialIngredientsText = '',
  initialNutrition = {},
  initialNutritionBasis = 'per_100g',
  initialServingSize = '',
  initialServingWeightGrams,
  photos = [],
  onComplete,
  onRetake,
  onCancel,
}: OCRReviewEditorProps): React.JSX.Element {
  const [activeTab, setActiveTab] = useState<'ingredients' | 'nutrition'>(
    mode === 'nutrition' ? 'nutrition' : 'ingredients',
  );

  const [confirmedIngredients, setConfirmedIngredients] = useState<{
    text: string;
    scan: ParsedIngredientScan;
  } | null>(null);

  const [confirmedNutrition, setConfirmedNutrition] = useState<{
    values: NutritionInfo;
    basis: NutritionBasis;
    meta: {
      servingSize?: string;
      servingWeightGrams?: number;
      isNormalized: boolean;
      isComparable: boolean;
    };
  } | null>(null);

  const handleIngredientsConfirmed = (text: string, scan: ParsedIngredientScan) => {
    setConfirmedIngredients({ text, scan });
    if (mode === 'both') {
      setActiveTab('nutrition');
    } else {
      onComplete({
        ingredientsText: text,
        parsedIngredients: scan,
      });
    }
  };

  const handleNutritionConfirmed = (
    values: NutritionInfo,
    basis: NutritionBasis,
    meta: {
      servingSize?: string;
      servingWeightGrams?: number;
      isNormalized: boolean;
      isComparable: boolean;
    },
  ) => {
    setConfirmedNutrition({ values, basis, meta });
    onComplete({
      ingredientsText: confirmedIngredients?.text ?? (initialIngredientsText || undefined),
      parsedIngredients: confirmedIngredients?.scan,
      nutrition: values,
      nutritionBasis: basis,
      servingSize: meta.servingSize,
      servingWeightGrams: meta.servingWeightGrams,
      isServingNormalized: meta.isNormalized,
      isComparable: meta.isComparable,
    });
  };

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.contentContainer}
      testID="ocr-review-editor"
      showsVerticalScrollIndicator={false}
    >
      {/* Top Header */}
      <View style={styles.topHeader}>
        {onCancel && (
          <TouchableOpacity style={styles.closeButton} onPress={onCancel} testID="review-editor-cancel">
            <Ionicons name="close" size={24} color={colors.neutral[700]} />
          </TouchableOpacity>
        )}
        <View style={styles.headerTexts}>
          <Text style={styles.mainTitle}>Packaging Verification</Text>
          <Text style={styles.mainSubtitle}>
            {photos.length > 0 ? `${photos.length} photo(s) • ` : ''}Confirm scanned values before NutriScan calculates evaluation
          </Text>
        </View>
      </View>

      {/* Captured Packaging Photo Preview */}
      <CapturedImagePreview photos={photos} />

      {/* Mode Tabs if 'both' */}
      {mode === 'both' && (
        <View style={styles.tabsContainer}>
          <TouchableOpacity
            style={[styles.tab, activeTab === 'ingredients' && styles.tabActive]}
            onPress={() => setActiveTab('ingredients')}
            testID="review-tab-ingredients"
          >
            <Ionicons
              name="document-text-outline"
              size={16}
              color={activeTab === 'ingredients' ? colors.primary[700] : colors.neutral[600]}
            />
            <Text
              style={[styles.tabText, activeTab === 'ingredients' && styles.tabTextActive]}
            >
              1. Ingredients {confirmedIngredients ? '✓' : ''}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.tab, activeTab === 'nutrition' && styles.tabActive]}
            onPress={() => setActiveTab('nutrition')}
            testID="review-tab-nutrition"
          >
            <Ionicons
              name="nutrition-outline"
              size={16}
              color={activeTab === 'nutrition' ? colors.primary[700] : colors.neutral[600]}
            />
            <Text
              style={[styles.tabText, activeTab === 'nutrition' && styles.tabTextActive]}
            >
              2. Nutrition {confirmedNutrition ? '✓' : ''}
            </Text>
          </TouchableOpacity>
        </View>
      )}

      {/* Active Editor Panel */}
      {activeTab === 'ingredients' ? (
        <IngredientTextEditor
          initialText={confirmedIngredients?.text || initialIngredientsText}
          onConfirm={handleIngredientsConfirmed}
          onRetake={onRetake ? () => onRetake('ingredients') : undefined}
        />
      ) : (
        <NutritionDataReview
          initialValues={confirmedNutrition?.values || initialNutrition}
          initialBasis={confirmedNutrition?.basis || initialNutritionBasis}
          initialServingSize={
            confirmedNutrition?.meta.servingSize || initialServingSize
          }
          initialServingWeightGrams={
            confirmedNutrition?.meta.servingWeightGrams || initialServingWeightGrams
          }
          onConfirm={handleNutritionConfirmed}
          onRetake={onRetake ? () => onRetake('nutrition') : undefined}
        />
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.neutral[50],
  },
  contentContainer: {
    padding: spacing.md,
    gap: spacing.md,
    paddingBottom: spacing['2xl'],
  },
  topHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.xs,
  },
  closeButton: {
    width: 40,
    height: 40,
    borderRadius: borderRadius.full,
    backgroundColor: colors.neutral[200],
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTexts: {
    flex: 1,
    gap: 2,
  },
  mainTitle: {
    fontFamily: fontFamily.bold,
    fontSize: fontSize.lg,
    color: colors.neutral[900],
  },
  mainSubtitle: {
    fontFamily: fontFamily.regular,
    fontSize: fontSize.xs,
    color: colors.neutral[600],
  },
  tabsContainer: {
    flexDirection: 'row',
    backgroundColor: colors.neutral[200],
    borderRadius: borderRadius.md,
    padding: 3,
  },
  tab: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: spacing.sm,
    borderRadius: borderRadius.sm,
  },
  tabActive: {
    backgroundColor: '#FFFFFF',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  tabText: {
    fontFamily: fontFamily.medium,
    fontSize: fontSize.xs,
    color: colors.neutral[600],
  },
  tabTextActive: {
    color: colors.primary[700],
    fontFamily: fontFamily.bold,
  },
});

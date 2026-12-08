/**
 * NutriScan — Manual Product Information Entry Screen
 *
 * Provides a complete manual entry alternative when packaging cannot be scanned clearly:
 *  - Product name & brand
 *  - Ingredient list
 *  - Nutrition panel with unit validations
 *  - Serving size
 *  - Allergen declarations
 *  - Never treats missing values as zero
 */
import React, { useState, useMemo, useCallback } from 'react';
import {
  View,
  Text,
  TextInput,
  StyleSheet,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';

import { Button } from '../src/components/ui/Button';
import { IconButton } from '../src/components/ui/IconButton';
import type { Product, NutritionInfo } from '../src/services/openFoodFacts/types';
import { setCached, getCached } from '../src/services/openFoodFacts/cache';
import { evaluateProduct, createEngineInput } from '../src/engine/evaluator';
import { saveRecentSearch } from '../src/features/recentSearches/recentSearches';
import { colors, semantic } from '../src/theme/colors';
import { fontFamily, fontSize } from '../src/theme/typography';
import { spacing, borderRadius } from '../src/theme/spacing';

export default function ManualProductEntryScreen(): React.JSX.Element {
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ barcode?: string; targetMode?: string }>();

  const barcode = typeof params.barcode === 'string' ? params.barcode.trim() : '000000000000';
  const existingProduct = useMemo(() => getCached(barcode), [barcode]);

  const [name, setName] = useState(existingProduct?.name ?? '');
  const [brand, setBrand] = useState(existingProduct?.brand ?? '');
  const [servingSize, setServingSize] = useState(existingProduct?.quantity ?? '');
  const [ingredientsText, setIngredientsText] = useState(
    existingProduct?.ingredientsText ?? '',
  );
  const [allergensText, setAllergensText] = useState(
    existingProduct?.allergens ? existingProduct.allergens.join(', ') : '',
  );

  // Nutrition field strings
  const [energyKcal, setEnergyKcal] = useState(
    existingProduct?.nutrition?.energyKcal !== undefined
      ? String(existingProduct.nutrition.energyKcal)
      : '',
  );
  const [fat, setFat] = useState(
    existingProduct?.nutrition?.fat !== undefined ? String(existingProduct.nutrition.fat) : '',
  );
  const [saturatedFat, setSaturatedFat] = useState(
    existingProduct?.nutrition?.saturatedFat !== undefined
      ? String(existingProduct.nutrition.saturatedFat)
      : '',
  );
  const [transFat, setTransFat] = useState(
    existingProduct?.nutrition?.transFat !== undefined
      ? String(existingProduct.nutrition.transFat)
      : '',
  );
  const [carbs, setCarbs] = useState(
    existingProduct?.nutrition?.carbohydrates !== undefined
      ? String(existingProduct.nutrition.carbohydrates)
      : '',
  );
  const [sugars, setSugars] = useState(
    existingProduct?.nutrition?.sugars !== undefined
      ? String(existingProduct.nutrition.sugars)
      : '',
  );
  const [addedSugars, setAddedSugars] = useState(
    existingProduct?.nutrition?.addedSugars !== undefined
      ? String(existingProduct.nutrition.addedSugars)
      : '',
  );
  const [protein, setProtein] = useState(
    existingProduct?.nutrition?.protein !== undefined
      ? String(existingProduct.nutrition.protein)
      : '',
  );
  const [fiber, setFiber] = useState(
    existingProduct?.nutrition?.fiber !== undefined
      ? String(existingProduct.nutrition.fiber)
      : '',
  );
  const [salt, setSalt] = useState(
    existingProduct?.nutrition?.salt !== undefined ? String(existingProduct.nutrition.salt) : '',
  );
  const [sodium, setSodium] = useState(
    existingProduct?.nutrition?.sodium !== undefined
      ? String(existingProduct.nutrition.sodium)
      : '',
  );

  const [validationError, setValidationError] = useState<string | null>(null);

  const parseNumber = (val: string): number | undefined => {
    const trimmed = val.trim();
    if (!trimmed) return undefined;
    const num = parseFloat(trimmed.replace(',', '.'));
    return isNaN(num) ? undefined : num;
  };

  const handleSubmit = useCallback(async () => {
    setValidationError(null);

    const numFat = parseNumber(fat);
    const numSatFat = parseNumber(saturatedFat);
    const numCarbs = parseNumber(carbs);
    const numSugars = parseNumber(sugars);

    // Validate relationships
    if (numSatFat !== undefined && numFat !== undefined && numSatFat > numFat) {
      setValidationError('Saturated fat cannot exceed total fat.');
      return;
    }

    if (numSugars !== undefined && numCarbs !== undefined && numSugars > numCarbs) {
      setValidationError('Sugars cannot exceed total carbohydrates.');
      return;
    }

    const nutrition: NutritionInfo = {
      energyKcal: parseNumber(energyKcal),
      fat: numFat,
      saturatedFat: numSatFat,
      transFat: parseNumber(transFat),
      carbohydrates: numCarbs,
      sugars: numSugars,
      addedSugars: parseNumber(addedSugars),
      protein: parseNumber(protein),
      fiber: parseNumber(fiber),
      salt: parseNumber(salt),
      sodium: parseNumber(sodium),
    };

    const allergensList = allergensText
      .split(',')
      .map((s) => s.trim().toLowerCase())
      .filter(Boolean);

    const product: Product = {
      barcode,
      name: name.trim() || 'Custom Product',
      brand: brand.trim() || undefined,
      quantity: servingSize.trim() || undefined,
      ingredientsText: ingredientsText.trim() || undefined,
      allergens: allergensList,
      nutrition,
      sourceMetadata: {
        dataSource: 'manual',
        ingredientsSource: ingredientsText.trim() ? 'manual' : undefined,
        nutritionSource: Object.values(nutrition).some((v) => v !== undefined)
          ? 'manual'
          : undefined,
        capturedAt: new Date().toISOString(),
      },
    };

    setCached(barcode, product);
    const engineInput = createEngineInput(product);
    const evalResult = evaluateProduct(engineInput);
    await saveRecentSearch(product, evalResult);

    router.replace({
      pathname: '/product',
      params: { barcode },
    });
  }, [
    barcode,
    name,
    brand,
    servingSize,
    ingredientsText,
    allergensText,
    energyKcal,
    fat,
    saturatedFat,
    transFat,
    carbs,
    sugars,
    addedSugars,
    protein,
    fiber,
    salt,
    sodium,
  ]);

  return (
    <KeyboardAvoidingView
      style={styles.flex}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView
        style={[styles.container, { backgroundColor: semantic.background }]}
        contentContainerStyle={[
          styles.content,
          {
            paddingTop: insets.top + spacing.md,
            paddingBottom: Math.max(insets.bottom, spacing['2xl']) + spacing.lg,
          },
        ]}
        keyboardShouldPersistTaps="handled"
        testID="manual-product-entry-screen"
      >
        {/* Top Header */}
        <View style={styles.topBar}>
          <IconButton
            icon="arrow-back"
            onPress={() => router.back()}
            accessibilityLabel="Back"
            backgroundColor={colors.neutral[100]}
            color={colors.neutral[700]}
          />
          <View style={styles.titleCol}>
            <Text style={styles.screenTitle}>Manual Product Entry</Text>
            <Text style={styles.screenSubtitle}>Barcode: {barcode}</Text>
          </View>
        </View>

        {validationError && (
          <View style={styles.errorBanner} testID="manual-entry-error">
            <Ionicons name="alert-circle" size={18} color={colors.error.main} />
            <Text style={styles.errorBannerText}>{validationError}</Text>
          </View>
        )}

        {/* Section 1: Basic Information */}
        <View style={styles.sectionCard}>
          <Text style={styles.sectionHeading}>Basic Information</Text>

          <View style={styles.fieldGroup}>
            <Text style={styles.inputLabel}>Product Name *</Text>
            <TextInput
              style={styles.textInput}
              value={name}
              onChangeText={setName}
              placeholder="e.g. Organic Oat Granola"
              placeholderTextColor={colors.neutral[400]}
              testID="manual-product-name-input"
            />
          </View>

          <View style={styles.fieldGroup}>
            <Text style={styles.inputLabel}>Brand Name</Text>
            <TextInput
              style={styles.textInput}
              value={brand}
              onChangeText={setBrand}
              placeholder="e.g. Nature Harvest"
              placeholderTextColor={colors.neutral[400]}
              testID="manual-product-brand-input"
            />
          </View>

          <View style={styles.fieldGroup}>
            <Text style={styles.inputLabel}>Serving Size or Pack Quantity</Text>
            <TextInput
              style={styles.textInput}
              value={servingSize}
              onChangeText={setServingSize}
              placeholder="e.g. 40g or 400g pack"
              placeholderTextColor={colors.neutral[400]}
              testID="manual-product-serving-input"
            />
          </View>
        </View>

        {/* Section 2: Ingredients & Allergens */}
        <View style={styles.sectionCard}>
          <Text style={styles.sectionHeading}>Ingredients & Allergens</Text>

          <View style={styles.fieldGroup}>
            <Text style={styles.inputLabel}>Ingredients List (in order of weight)</Text>
            <TextInput
              style={[styles.textInput, styles.multilineInput]}
              value={ingredientsText}
              onChangeText={setIngredientsText}
              multiline
              numberOfLines={4}
              placeholder="e.g. Rolled oats, sugar, palm oil, cocoa powder, salt, vanilla extract..."
              placeholderTextColor={colors.neutral[400]}
              textAlignVertical="top"
              testID="manual-ingredients-input"
            />
          </View>

          <View style={styles.fieldGroup}>
            <Text style={styles.inputLabel}>Allergens (comma separated)</Text>
            <TextInput
              style={styles.textInput}
              value={allergensText}
              onChangeText={setAllergensText}
              placeholder="e.g. Oats, gluten, milk"
              placeholderTextColor={colors.neutral[400]}
              testID="manual-allergens-input"
            />
          </View>
        </View>

        {/* Section 3: Nutritional Values (Per 100g) */}
        <View style={styles.sectionCard}>
          <View style={styles.nutritionHeader}>
            <Text style={styles.sectionHeading}>Nutrition Facts (per 100g)</Text>
            <Text style={styles.nutritionSub}>Leave blank if not declared</Text>
          </View>

          <View style={styles.gridContainer}>
            <View style={styles.gridItem}>
              <Text style={styles.gridLabel}>Energy (kcal)</Text>
              <TextInput
                style={styles.gridInput}
                value={energyKcal}
                onChangeText={setEnergyKcal}
                keyboardType="decimal-pad"
                placeholder="—"
                placeholderTextColor={colors.neutral[400]}
                testID="manual-energy-input"
              />
            </View>

            <View style={styles.gridItem}>
              <Text style={styles.gridLabel}>Total Fat (g)</Text>
              <TextInput
                style={styles.gridInput}
                value={fat}
                onChangeText={setFat}
                keyboardType="decimal-pad"
                placeholder="—"
                placeholderTextColor={colors.neutral[400]}
                testID="manual-fat-input"
              />
            </View>

            <View style={styles.gridItem}>
              <Text style={styles.gridLabel}>Saturated Fat (g)</Text>
              <TextInput
                style={styles.gridInput}
                value={saturatedFat}
                onChangeText={setSaturatedFat}
                keyboardType="decimal-pad"
                placeholder="—"
                placeholderTextColor={colors.neutral[400]}
                testID="manual-satfat-input"
              />
            </View>

            <View style={styles.gridItem}>
              <Text style={styles.gridLabel}>Trans Fat (g)</Text>
              <TextInput
                style={styles.gridInput}
                value={transFat}
                onChangeText={setTransFat}
                keyboardType="decimal-pad"
                placeholder="—"
                placeholderTextColor={colors.neutral[400]}
                testID="manual-transfat-input"
              />
            </View>

            <View style={styles.gridItem}>
              <Text style={styles.gridLabel}>Carbohydrates (g)</Text>
              <TextInput
                style={styles.gridInput}
                value={carbs}
                onChangeText={setCarbs}
                keyboardType="decimal-pad"
                placeholder="—"
                placeholderTextColor={colors.neutral[400]}
                testID="manual-carbs-input"
              />
            </View>

            <View style={styles.gridItem}>
              <Text style={styles.gridLabel}>Sugars (g)</Text>
              <TextInput
                style={styles.gridInput}
                value={sugars}
                onChangeText={setSugars}
                keyboardType="decimal-pad"
                placeholder="—"
                placeholderTextColor={colors.neutral[400]}
                testID="manual-sugars-input"
              />
            </View>

            <View style={styles.gridItem}>
              <Text style={styles.gridLabel}>Added Sugars (g)</Text>
              <TextInput
                style={styles.gridInput}
                value={addedSugars}
                onChangeText={setAddedSugars}
                keyboardType="decimal-pad"
                placeholder="—"
                placeholderTextColor={colors.neutral[400]}
                testID="manual-added-sugars-input"
              />
            </View>

            <View style={styles.gridItem}>
              <Text style={styles.gridLabel}>Protein (g)</Text>
              <TextInput
                style={styles.gridInput}
                value={protein}
                onChangeText={setProtein}
                keyboardType="decimal-pad"
                placeholder="—"
                placeholderTextColor={colors.neutral[400]}
                testID="manual-protein-input"
              />
            </View>

            <View style={styles.gridItem}>
              <Text style={styles.gridLabel}>Fibre (g)</Text>
              <TextInput
                style={styles.gridInput}
                value={fiber}
                onChangeText={setFiber}
                keyboardType="decimal-pad"
                placeholder="—"
                placeholderTextColor={colors.neutral[400]}
                testID="manual-fiber-input"
              />
            </View>

            <View style={styles.gridItem}>
              <Text style={styles.gridLabel}>Salt (g)</Text>
              <TextInput
                style={styles.gridInput}
                value={salt}
                onChangeText={setSalt}
                keyboardType="decimal-pad"
                placeholder="—"
                placeholderTextColor={colors.neutral[400]}
                testID="manual-salt-input"
              />
            </View>

            <View style={styles.gridItem}>
              <Text style={styles.gridLabel}>Sodium (g)</Text>
              <TextInput
                style={styles.gridInput}
                value={sodium}
                onChangeText={setSodium}
                keyboardType="decimal-pad"
                placeholder="—"
                placeholderTextColor={colors.neutral[400]}
                testID="manual-sodium-input"
              />
            </View>
          </View>
        </View>

        <Button
          title="Save & Evaluate Product"
          onPress={handleSubmit}
          variant="primary"
          icon="checkmark-circle-outline"
          fullWidth
          testID="manual-product-submit-button"
        />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  container: {
    flex: 1,
  },
  content: {
    paddingHorizontal: spacing.md,
    gap: spacing.md,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginBottom: spacing.xs,
  },
  titleCol: {
    flex: 1,
    gap: 2,
  },
  screenTitle: {
    fontFamily: fontFamily.bold,
    fontSize: fontSize.lg,
    color: colors.neutral[900],
  },
  screenSubtitle: {
    fontFamily: 'monospace',
    fontSize: fontSize.xs,
    color: colors.neutral[600],
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.error.light,
    padding: spacing.sm,
    borderRadius: borderRadius.md,
    borderWidth: 1,
    borderColor: '#FECACA',
  },
  errorBannerText: {
    fontFamily: fontFamily.medium,
    fontSize: fontSize.xs,
    color: colors.error.dark,
  },
  sectionCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: borderRadius.lg,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.neutral[200],
    gap: spacing.sm,
  },
  sectionHeading: {
    fontFamily: fontFamily.bold,
    fontSize: fontSize.sm,
    color: colors.neutral[900],
  },
  nutritionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  nutritionSub: {
    fontFamily: fontFamily.regular,
    fontSize: 11,
    color: colors.neutral[500],
  },
  fieldGroup: {
    gap: 4,
  },
  inputLabel: {
    fontFamily: fontFamily.medium,
    fontSize: fontSize.xs,
    color: colors.neutral[700],
  },
  textInput: {
    backgroundColor: colors.neutral[50],
    borderWidth: 1,
    borderColor: colors.neutral[300],
    borderRadius: borderRadius.md,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    fontFamily: fontFamily.regular,
    fontSize: fontSize.sm,
    color: colors.neutral[900],
  },
  multilineInput: {
    minHeight: 80,
  },
  gridContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  gridItem: {
    width: '47%',
    gap: 4,
  },
  gridLabel: {
    fontFamily: fontFamily.medium,
    fontSize: 11,
    color: colors.neutral[700],
  },
  gridInput: {
    backgroundColor: colors.neutral[50],
    borderWidth: 1,
    borderColor: colors.neutral[300],
    borderRadius: borderRadius.sm,
    paddingHorizontal: spacing.sm,
    paddingVertical: 6,
    fontFamily: fontFamily.regular,
    fontSize: fontSize.sm,
    color: colors.neutral[900],
  },
});

/**
 * NutriScan — Package Scanning & OCR Screen
 *
 * Dedicated screen for packaging image capture, OCR extraction,
 * and user verification for ingredients and nutritional fact panels.
 */
import React, { useState, useCallback, useMemo } from 'react';
import { Alert, View, StyleSheet } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { IngredientCameraScanner } from '../src/components/packaging/IngredientCameraScanner';
import { NutritionLabelScanner } from '../src/components/packaging/NutritionLabelScanner';
import {
  OCRReviewEditor,
  type ConfirmedReviewData,
} from '../src/components/packaging/OCRReviewEditor';
import { OCRProcessingIndicator } from '../src/components/packaging/OCRProcessingIndicator';
import { parseScannedNutrition } from '../src/services/ocr/nutritionOcrParser';
import {
  recognizePackagingImage,
  recognizeMultiplePackagingImages,
} from '../src/services/ocr/ocrEngine';
import type { CapturedPackagingPhoto, ProductDataSourceKind } from '../src/services/ocr/types';
import type { Product } from '../src/services/openFoodFacts/types';
import { setCached, getCached } from '../src/services/openFoodFacts/cache';
import { evaluateProduct, createEngineInput } from '../src/engine/evaluator';
import { saveRecentSearch } from '../src/features/recentSearches/recentSearches';

export default function PackageScannerScreen(): React.JSX.Element {
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{
    barcode?: string;
    mode?: 'ingredients' | 'nutrition' | 'both';
    step?: 'scan' | 'review';
  }>();

  const barcode = typeof params.barcode === 'string' ? params.barcode.trim() : '000000000000';
  const initialMode = (params.mode as 'ingredients' | 'nutrition' | 'both') || 'ingredients';
  const [mode, setMode] = useState<'ingredients' | 'nutrition' | 'both'>(initialMode);
  const [step, setStep] = useState<'scan' | 'review'>(params.step === 'review' ? 'review' : 'scan');

  // Existing cached or looked-up product if available
  const existingProduct = useMemo(() => getCached(barcode), [barcode]);

  // Scanned photos state
  const [capturedPhotos, setCapturedPhotos] = useState<CapturedPackagingPhoto[]>([]);
  const [isOcrProcessing, setIsOcrProcessing] = useState(false);
  const [ocrStatusMessage, setOcrStatusMessage] = useState<string | null>(null);

  // OCR extracted state
  const [extractedIngredientsText, setExtractedIngredientsText] = useState(
    existingProduct?.ingredientsText ?? '',
  );
  const [extractedNutrition, setExtractedNutrition] = useState(existingProduct?.nutrition ?? {});

  const handleIngredientsCaptured = useCallback(
    async (photos: CapturedPackagingPhoto[]) => {
      setCapturedPhotos((prev) => [...prev, ...photos]);
      setIsOcrProcessing(true);
      setOcrStatusMessage('Extracting ingredients with on-device Google ML Kit...');

      try {
        const ocrResult = await recognizeMultiplePackagingImages(photos.map((p) => p.uri));
        if (ocrResult.success && ocrResult.fullText.trim().length > 0) {
          setExtractedIngredientsText(ocrResult.fullText.trim());
        } else {
          setExtractedIngredientsText(existingProduct?.ingredientsText ?? '');
          Alert.alert(
            'Ingredients not recognized',
            `${ocrResult.error ?? 'No text could be read from the captured image.'} You can continue by entering the ingredients manually.`,
          );
        }
      } catch (error: unknown) {
        setExtractedIngredientsText(existingProduct?.ingredientsText ?? '');
        Alert.alert(
          'Ingredients not recognized',
          error instanceof Error
            ? error.message
            : 'An unexpected OCR error occurred. You can enter the ingredients manually.',
        );
      } finally {
        setIsOcrProcessing(false);
        setOcrStatusMessage(null);
        if (mode === 'both') {
          // In 'both' mode, continue straight to nutrition label scanning
          setMode('nutrition');
          setStep('scan');
        } else {
          setStep('review');
        }
      }
    },
    [existingProduct?.ingredientsText, mode],
  );

  const handleNutritionCaptured = useCallback(
    async (photo: CapturedPackagingPhoto) => {
      setCapturedPhotos((prev) => [...prev.filter((p) => p.id !== photo.id), photo]);
      setIsOcrProcessing(true);
      setOcrStatusMessage('Extracting nutrition facts with on-device Google ML Kit...');

      try {
        const ocrResult = await recognizePackagingImage(photo.uri);
        if (ocrResult.success && ocrResult.fullText.trim().length > 0) {
          const parsed = parseScannedNutrition(ocrResult.fullText);
          setExtractedNutrition(parsed.values);
        } else {
          setExtractedNutrition(existingProduct?.nutrition ?? {});
          Alert.alert(
            'Nutrition not recognized',
            `${ocrResult.error ?? 'No text could be read from the captured image.'} You can continue by entering the values manually.`,
          );
        }
      } catch (error: unknown) {
        setExtractedNutrition(existingProduct?.nutrition ?? {});
        Alert.alert(
          'Nutrition not recognized',
          error instanceof Error
            ? error.message
            : 'An unexpected OCR error occurred. You can enter the values manually.',
        );
      } finally {
        setIsOcrProcessing(false);
        setOcrStatusMessage(null);
        setStep('review');
      }
    },
    [existingProduct?.nutrition],
  );

  const handleManualInputSelect = useCallback(() => {
    router.push({
      pathname: '/manual-product-entry',
      params: { barcode, targetMode: mode },
    });
  }, [barcode, mode]);

  const handleReviewComplete = useCallback(
    async (confirmed: ConfirmedReviewData) => {
      const hasIngredients = Boolean(confirmed.ingredientsText && confirmed.ingredientsText.trim());
      const hasNutrition = Boolean(
        confirmed.nutrition && Object.keys(confirmed.nutrition).length > 0,
      );

      let dataSource: ProductDataSourceKind = 'ocr_combined';
      if (hasIngredients && !hasNutrition) {
        dataSource = 'ocr_ingredients';
      } else if (!hasIngredients && hasNutrition) {
        dataSource = 'ocr_nutrition';
      }

      const mergedProduct: Product = {
        barcode,
        name: existingProduct?.name ?? 'Packaging Scanned Product',
        brand: existingProduct?.brand ?? 'Physical Packaging Scan',
        imageUrl: existingProduct?.imageUrl,
        quantity: existingProduct?.quantity,
        ingredientsText: confirmed.ingredientsText || existingProduct?.ingredientsText,
        allergens: confirmed.parsedIngredients?.allergens ?? existingProduct?.allergens ?? [],
        nutrition: confirmed.nutrition ?? existingProduct?.nutrition,
        sourceMetadata: {
          dataSource,
          ingredientsSource: hasIngredients
            ? 'ocr'
            : existingProduct?.sourceMetadata?.ingredientsSource,
          nutritionSource: hasNutrition ? 'ocr' : existingProduct?.sourceMetadata?.nutritionSource,
          ingredientsConfidence: confirmed.parsedIngredients?.overallConfidence,
          nutritionConfidence: 85,
          capturedImages: capturedPhotos.map((p) => p.uri),
          servingSize: confirmed.servingSize,
          isServingNormalized: confirmed.isServingNormalized,
          rawScannedIngredients: confirmed.ingredientsText,
          capturedAt: new Date().toISOString(),
        },
      };

      // 1. Cache product so useProductLookup(barcode) finds it instantly
      setCached(barcode, mergedProduct);

      // 2. Evaluate with NutriScan Rule Engine
      const engineInput = createEngineInput(mergedProduct);
      const evalResult = evaluateProduct(engineInput);

      // 3. Save to recent searches history
      await saveRecentSearch(mergedProduct, evalResult);

      // 4. Navigate to product screen
      router.replace({
        pathname: '/product',
        params: { barcode },
      });
    },
    [barcode, existingProduct, capturedPhotos],
  );

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      {isOcrProcessing && <OCRProcessingIndicator statusMessage={ocrStatusMessage ?? undefined} />}
      {step === 'scan' ? (
        mode === 'nutrition' ? (
          <NutritionLabelScanner
            onCaptureComplete={handleNutritionCaptured}
            onManualInputSelect={handleManualInputSelect}
            onBack={() => router.back()}
          />
        ) : (
          <IngredientCameraScanner
            onCaptureComplete={handleIngredientsCaptured}
            onManualInputSelect={handleManualInputSelect}
            onBack={() => router.back()}
          />
        )
      ) : (
        <OCRReviewEditor
          mode={mode}
          initialIngredientsText={extractedIngredientsText}
          initialNutrition={extractedNutrition}
          photos={capturedPhotos}
          onComplete={handleReviewComplete}
          onRetake={(sec) => {
            setMode(sec);
            setStep('scan');
          }}
          onCancel={() => setStep('scan')}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000000',
  },
});

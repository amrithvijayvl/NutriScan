import ReactTestRenderer, { act } from 'react-test-renderer';

// Mock vector icons for Jest
jest.mock('@expo/vector-icons', () => ({
  Ionicons: 'Ionicons',
}));

import { PackagingScanFallback } from '../../src/components/packaging/PackagingScanFallback';
import { DataSourceIndicator } from '../../src/components/packaging/DataSourceIndicator';
import { OCRConfidenceIndicator } from '../../src/components/packaging/OCRConfidenceIndicator';
import { IngredientTextEditor } from '../../src/components/packaging/IngredientTextEditor';
import { NutritionDataReview } from '../../src/components/packaging/NutritionDataReview';
import { IncompletePackagingNotice } from '../../src/components/product/QuickProductOverview';
import { evaluateProduct, createEngineInput } from '../../src/engine/evaluator';
import type { Product } from '../../src/services/openFoodFacts/types';

// Helper to find all text in rendered tree
function getAllText(node: unknown): string {
  if (!node) return '';
  if (typeof node === 'string') return node;
  if (Array.isArray(node)) {
    return node.map(getAllText).join(' ').replace(/\s+/g, ' ');
  }
  const obj = node as { children?: unknown[]; props?: { children?: unknown } };
  const children = obj.children ?? (Array.isArray(obj.props?.children) ? obj.props?.children : [obj.props?.children]);
  if (!children || !Array.isArray(children)) return '';
  const joined = children.map(getAllText).join(' ');
  return joined.replace(/\s+/g, ' ');
}

describe('Packaging Scan Fallback & Review UI Flow', () => {
  describe('PackagingScanFallback Component', () => {
    test('renders required fallback messaging and all specified actions', () => {
      const onScanIngredients = jest.fn();
      const onScanNutrition = jest.fn();
      const onScanBoth = jest.fn();
      const onManualEntry = jest.fn();
      const onRetry = jest.fn();
      const onCancel = jest.fn();

      let renderer: ReactTestRenderer.ReactTestRenderer;
      act(() => {
        renderer = ReactTestRenderer.create(
          <PackagingScanFallback
            barcode="7613035987123"
            onScanIngredients={onScanIngredients}
            onScanNutrition={onScanNutrition}
            onScanBoth={onScanBoth}
            onManualEntry={onManualEntry}
            onRetry={onRetry}
            onCancel={onCancel}
          />,
        );
      });

      const root = renderer!.root;
      const text = getAllText(renderer!.toJSON());

      expect(text.toLowerCase()).toContain('product information not found');
      expect(text).toContain("We couldn't find complete information for this product.");
      expect(text).toContain('7613035987123');

      // Check actions
      const scanIngredientsBtn = root.findByProps({ testID: 'fallback-scan-ingredients' });
      const scanNutritionBtn = root.findByProps({ testID: 'fallback-scan-nutrition' });
      const scanBothBtn = root.findByProps({ testID: 'fallback-scan-both' });
      const manualEntryBtn = root.findByProps({ testID: 'fallback-manual-entry' });
      const retryBtn = root.findByProps({ testID: 'fallback-retry-lookup' });
      const cancelBtn = root.findByProps({ testID: 'fallback-cancel' });

      expect(scanIngredientsBtn).toBeDefined();
      expect(scanNutritionBtn).toBeDefined();
      expect(scanBothBtn).toBeDefined();
      expect(manualEntryBtn).toBeDefined();
      expect(retryBtn).toBeDefined();
      expect(cancelBtn).toBeDefined();

      // Trigger actions
      act(() => {
        scanIngredientsBtn.props.onPress();
        scanNutritionBtn.props.onPress();
        scanBothBtn.props.onPress();
        manualEntryBtn.props.onPress();
        retryBtn.props.onPress();
        cancelBtn.props.onPress();
      });

      expect(onScanIngredients).toHaveBeenCalledTimes(1);
      expect(onScanNutrition).toHaveBeenCalledTimes(1);
      expect(onScanBoth).toHaveBeenCalledTimes(1);
      expect(onManualEntry).toHaveBeenCalledTimes(1);
      expect(onRetry).toHaveBeenCalledTimes(1);
      expect(onCancel).toHaveBeenCalledTimes(1);
    });
  });

  describe('DataSourceIndicator Component', () => {
    test('displays Open Food Facts API label for standard API product', () => {
      let renderer: ReactTestRenderer.ReactTestRenderer;
      act(() => {
        renderer = ReactTestRenderer.create(<DataSourceIndicator dataSource="api" />);
      });
      const text = getAllText(renderer!.toJSON());
      expect(text).toContain('Open Food Facts API');
    });

    test('displays Packaging Scan (Ingredients) for ingredient OCR scan', () => {
      let renderer: ReactTestRenderer.ReactTestRenderer;
      act(() => {
        renderer = ReactTestRenderer.create(
          <DataSourceIndicator dataSource="ocr_ingredients" ingredientsConfidence={88} />,
        );
      });
      const text = getAllText(renderer!.toJSON());
      expect(text).toContain('Packaging Scan (Ingredients)');
      expect(text).toContain('88%');
    });

    test('displays Manual Entry for user-entered data', () => {
      let renderer: ReactTestRenderer.ReactTestRenderer;
      act(() => {
        renderer = ReactTestRenderer.create(<DataSourceIndicator dataSource="manual" />);
      });
      const text = getAllText(renderer!.toJSON());
      expect(text).toContain('Manual Entry');
    });
  });

  describe('OCRConfidenceIndicator Component', () => {
    test('displays high confidence without warning banner', () => {
      let renderer: ReactTestRenderer.ReactTestRenderer;
      act(() => {
        renderer = ReactTestRenderer.create(
          <OCRConfidenceIndicator confidence={92} level="high" />,
        );
      });
      const text = getAllText(renderer!.toJSON());
      expect(text).toContain('High Confidence');
      expect(text).toContain('92%');
      expect(() => renderer!.root.findByProps({ testID: 'ocr-low-confidence-warning' })).toThrow();
    });

    test('displays prominent warning banner when confidence is low', () => {
      let renderer: ReactTestRenderer.ReactTestRenderer;
      act(() => {
        renderer = ReactTestRenderer.create(
          <OCRConfidenceIndicator confidence={45} level="low" uncertainWordsCount={4} />,
        );
      });
      const text = getAllText(renderer!.toJSON());
      expect(text).toContain('Low Confidence');
      expect(text).toContain('45%');
      expect(text).toContain('4 uncertain');

      const warning = renderer!.root.findByProps({ testID: 'ocr-low-confidence-warning' });
      expect(warning).toBeDefined();
      expect(getAllText(warning)).toContain('Please check the scanned text carefully');
    });
  });

  describe('IngredientTextEditor Component', () => {
    test('renders editable text, detects tokens, and enables confirmation', () => {
      const onConfirm = jest.fn();
      let renderer: ReactTestRenderer.ReactTestRenderer;

      act(() => {
        renderer = ReactTestRenderer.create(
          <IngredientTextEditor
            initialText="Wheat flour, sugar, palm oil, cocoa powder, salt. Contains: wheat."
            onConfirm={onConfirm}
          />,
        );
      });

      const text = getAllText(renderer!.toJSON());
      expect(text).toContain('Review Scanned Ingredients');
      expect(text).toContain('5 Ingredients');
      expect(text).toContain('1 Allergens');

      const input = renderer!.root.findByProps({ testID: 'scanned-ingredients-input' });
      expect(input.props.value).toContain('Wheat flour');

      const confirmBtn = renderer!.root.findByProps({ testID: 'confirm-ingredients-button' });
      act(() => {
        confirmBtn.props.onPress();
      });

      expect(onConfirm).toHaveBeenCalledTimes(1);
      expect(onConfirm.mock.calls[0][0]).toContain('Wheat flour');
      expect(onConfirm.mock.calls[0][1].ingredients).toContain('Wheat flour');
    });
  });

  describe('NutritionDataReview Component', () => {
    test('normalizes per-serving values when verified gram weight is provided', () => {
      const onConfirm = jest.fn();
      let renderer: ReactTestRenderer.ReactTestRenderer;

      act(() => {
        renderer = ReactTestRenderer.create(
          <NutritionDataReview
            initialValues={{
              energyKcal: 120,
              fat: 4,
              carbohydrates: 15,
              sugars: 6,
              protein: 3,
              salt: 0.2,
            }}
            initialBasis="per_serving"
            initialServingSize="30g"
            initialServingWeightGrams={30}
            onConfirm={onConfirm}
          />,
        );
      });

      const text = getAllText(renderer!.toJSON());
      expect(text).toContain('automatically normalized to per 100g');

      const confirmBtn = renderer!.root.findByProps({ testID: 'confirm-nutrition-button' });
      act(() => {
        confirmBtn.props.onPress();
      });

      expect(onConfirm).toHaveBeenCalledTimes(1);
      const confirmedValues = onConfirm.mock.calls[0][0];
      const meta = onConfirm.mock.calls[0][2];
      expect(meta.isNormalized).toBe(true);
      expect(meta.isComparable).toBe(true);
      // 120 / 30 * 100 = 400 kcal
      expect(confirmedValues.energyKcal).toBe(400);
    });

    test('marks per-serving values as not comparable when serving weight is missing', () => {
      const onConfirm = jest.fn();
      let renderer: ReactTestRenderer.ReactTestRenderer;

      act(() => {
        renderer = ReactTestRenderer.create(
          <NutritionDataReview
            initialValues={{
              energyKcal: 150,
              fat: 5,
            }}
            initialBasis="per_serving"
            initialServingSize="1 bottle"
            onConfirm={onConfirm}
          />,
        );
      });

      const text = getAllText(renderer!.toJSON());
      expect(text).toContain('values remain per-serving and are marked not comparable');

      const confirmBtn = renderer!.root.findByProps({ testID: 'confirm-nutrition-button' });
      act(() => {
        confirmBtn.props.onPress();
      });

      expect(onConfirm).toHaveBeenCalledTimes(1);
      const meta = onConfirm.mock.calls[0][2];
      expect(meta.isNormalized).toBe(false);
      expect(meta.isComparable).toBe(false);
    });
  });

  describe('Incomplete Packaging Scan Engine Evaluation', () => {
    test('evaluates ingredient-only packaging scan with proper caveat without fake nutrition zeros', () => {
      const scannedProduct: Product = {
        barcode: '8901234567890',
        name: 'Packaging Scanned Snack',
        ingredientsText: 'Whole wheat flour, palm oil, sugar, salt, sodium bicarbonate (E500). Contains: wheat.',
        allergens: ['wheat'],
        sourceMetadata: {
          dataSource: 'ocr_ingredients',
          ingredientsConfidence: 85,
          capturedAt: new Date().toISOString(),
        },
      };

      const engineInput = createEngineInput(scannedProduct);
      const evaluation = evaluateProduct(engineInput);

      // Core nutrition is missing
      expect(evaluation.dataQuality.coreNutrientCompleteness).toBe(0);
      expect(evaluation.dataQuality.confidence).toBe('LOW');

      // But ingredients WERE evaluated!
      expect(evaluation.dataQuality.ingredientsAvailable).toBe(true);
      expect(evaluation.dietaryFindings.length).toBeGreaterThan(0);

      // And dataSource is properly preserved
      expect(evaluation.dataSource).toBe('Packaging Scan (Ingredients)');
    });

    test('renders IncompletePackagingNotice when only ingredients or only nutrition is present', () => {
      const ingOnlyProduct: Product = {
        barcode: '123456789012',
        name: 'Ingredient Only Snack',
        ingredientsText: 'Oats, honey, almonds.',
        allergens: ['almonds'],
      };

      let renderer: ReactTestRenderer.ReactTestRenderer;
      act(() => {
        renderer = ReactTestRenderer.create(
          <IncompletePackagingNotice
            product={ingOnlyProduct}
            onScanNutrition={jest.fn()}
          />,
        );
      });

      const text = getAllText(renderer!.toJSON());
      expect(text).toContain('Ingredient analysis is available, but complete nutritional evaluation requires the nutrition label.');
    });
  });
});

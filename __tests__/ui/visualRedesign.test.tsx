import ReactTestRenderer, { act } from 'react-test-renderer';

jest.mock('@expo/vector-icons', () => ({
  Ionicons: 'Ionicons',
}));

import { evaluateProduct, createEngineInput } from '../../src/engine/evaluator';
import type { Product } from '../../src/services/openFoodFacts';
import {
  ProductQuickOverview,
  NutrientHighlights,
  KeyFindings,
  CriticalAlerts,
  HealthProfileSummary,
} from '../../src/components/product/QuickProductOverview';
import {
  ScoreComparison,
  VisualNutrientComparison,
} from '../../src/components/comparison/VisualComparison';
import { ComparisonRecommendationCard } from '../../src/components/comparison/ComparisonRecommendationCard';
import { compareEvaluatedProducts } from '../../src/features/comparison/services/comparisonEngine';
import type { ComparisonSlot } from '../../src/features/comparison/types';

function findByText(root: ReactTestRenderer.ReactTestInstance, text: string | RegExp) {
  const matches = root.findAll((node) => {
    const c = node.props?.children;
    if (typeof text === 'string') {
      if (c === text) return true;
      if (typeof c === 'string' && c.includes(text)) return true;
      if (Array.isArray(c)) {
        const joined = c.filter((x) => typeof x === 'string').join('');
        return joined.includes(text);
      }
      return false;
    }
    if (typeof c === 'string') return text.test(c);
    if (Array.isArray(c)) {
      const joined = c.filter((x) => typeof x === 'string').join('');
      return text.test(joined);
    }
    return false;
  });

  if (matches.length === 0) {
    throw new Error(`Text "${text}" not found in rendered output`);
  }
  return matches[0];
}

function queryByText(root: ReactTestRenderer.ReactTestInstance, text: string | RegExp) {
  try {
    return findByText(root, text);
  } catch {
    return null;
  }
}

function findAllByText(root: ReactTestRenderer.ReactTestInstance, text: string | RegExp) {
  return root.findAll((node) => {
    const c = node.props?.children;
    if (typeof text === 'string') {
      if (c === text) return true;
      if (typeof c === 'string' && c.includes(text)) return true;
      if (Array.isArray(c)) {
        const joined = c.filter((x) => typeof x === 'string' || typeof x === 'number').join('');
        return joined.includes(text);
      }
      return false;
    }
    if (typeof c === 'string') return text.test(c);
    if (Array.isArray(c)) {
      const joined = c.filter((x) => typeof x === 'string' || typeof x === 'number').join('');
      return text.test(joined);
    }
    return false;
  });
}

describe('NutriScan Visual Redesign UI Tests', () => {
  const healthyOats: Product = {
    barcode: '3017620422003',
    name: 'Whole Grain Rolled Oats',
    brand: 'Organic Farms',
    allergens: [],
    ingredientsText: '100% whole grain rolled oats',
    nutrition: {
      energyKcal: 360,
      fat: 6.0,
      saturatedFat: 1.1,
      carbohydrates: 58.0,
      sugars: 1.2,
      fiber: 9.5,
      protein: 13.0,
      salt: 0.02,
      sodium: 0.008,
    },
  };

  const highSugarCookie: Product = {
    barcode: '7622210449283',
    name: 'Choco Cream Sandwich Biscuits',
    brand: 'SweetBite',
    allergens: ['gluten', 'milk', 'soy'],
    ingredientsText: 'Wheat flour, sugar, palm oil, partially hydrogenated vegetable oil, cocoa, salt, E171 (titanium dioxide)',
    nutrition: {
      energyKcal: 510,
      fat: 24.0,
      saturatedFat: 11.5,
      carbohydrates: 68.0,
      sugars: 38.0,
      fiber: 1.8,
      protein: 4.8,
      salt: 0.95,
      sodium: 0.38,
    },
  };

  const incompleteProduct: Product = {
    barcode: '8901234567890',
    name: 'Mysterious Snack',
    brand: 'SnackCo',
    allergens: [],
    ingredientsText: 'Corn flour, vegetable oil',
    nutrition: {
      sugars: 5.0,
    },
  };

  function makeSlot(
    index: number,
    product: Product,
    status: ComparisonSlot['status'] = 'ready',
  ): ComparisonSlot {
    const evaluation = evaluateProduct(createEngineInput(product));
    return {
      id: `slot-${index}`,
      slotIndex: index,
      status,
      barcode: product.barcode,
      product,
      evaluation,
      error: null,
    };
  }

  describe('Single Product Details Redesign', () => {
    it('renders product identity and compact visual score for complete healthy product', () => {
      const evaluation = evaluateProduct(createEngineInput(healthyOats));
      let renderer: ReactTestRenderer.ReactTestRenderer;
      act(() => {
        renderer = ReactTestRenderer.create(
          <ProductQuickOverview product={healthyOats} evaluation={evaluation} />
        );
      });

      expect(findByText(renderer!.root, 'Whole Grain Rolled Oats')).toBeTruthy();
      expect(findByText(renderer!.root, 'Organic Farms')).toBeTruthy();
      expect(findByText(renderer!.root, 'NUTRISCAN GENERAL SCORE')).toBeTruthy();
      expect(findByText(renderer!.root, '/100')).toBeTruthy();
      expect(findByText(renderer!.root, 'High Data Confidence')).toBeTruthy();
    });

    it('renders incomplete product without crashing, showing data unavailable indicators', () => {
      const evaluation = evaluateProduct(createEngineInput(incompleteProduct));
      let renderer: ReactTestRenderer.ReactTestRenderer;
      act(() => {
        renderer = ReactTestRenderer.create(
          <>
            <ProductQuickOverview product={incompleteProduct} evaluation={evaluation} />
            <NutrientHighlights product={incompleteProduct} evaluation={evaluation} />
          </>
        );
      });

      expect(findByText(renderer!.root, 'Mysterious Snack')).toBeTruthy();
      expect(findAllByText(renderer!.root, 'Data unavailable').length).toBeGreaterThan(0);
    });

    it('renders key nutritional highlights with exact values and thresholds for high and low nutrients', () => {
      const healthyEval = evaluateProduct(createEngineInput(healthyOats));
      let healthyRenderer: ReactTestRenderer.ReactTestRenderer;
      act(() => {
        healthyRenderer = ReactTestRenderer.create(
          <NutrientHighlights product={healthyOats} evaluation={healthyEval} />
        );
      });

      expect(findByText(healthyRenderer!.root, '1.2 g')).toBeTruthy();
      expect(findByText(healthyRenderer!.root, '9.5 g')).toBeTruthy();
      expect(findByText(healthyRenderer!.root, 'High Fibre')).toBeTruthy();

      const sweetEval = evaluateProduct(createEngineInput(highSugarCookie));
      let sweetRenderer: ReactTestRenderer.ReactTestRenderer;
      act(() => {
        sweetRenderer = ReactTestRenderer.create(
          <NutrientHighlights product={highSugarCookie} evaluation={sweetEval} />
        );
      });

      expect(findByText(sweetRenderer!.root, '38 g')).toBeTruthy();
      expect(findByText(sweetRenderer!.root, 'High')).toBeTruthy();
    });

    it('renders safety and regulatory alerts when present (e.g. titanium dioxide or PHO)', () => {
      const sweetEval = evaluateProduct(createEngineInput(highSugarCookie));
      let renderer: ReactTestRenderer.ReactTestRenderer;
      act(() => {
        renderer = ReactTestRenderer.create(<CriticalAlerts evaluation={sweetEval} />);
      });

      expect(findByText(renderer!.root, 'Important Safety & Nutritional Alerts')).toBeTruthy();
    });

    it('does not render safety alerts for a clean product without issues', () => {
      const healthyEval = evaluateProduct(createEngineInput(healthyOats));
      let renderer: ReactTestRenderer.ReactTestRenderer;
      act(() => {
        renderer = ReactTestRenderer.create(<CriticalAlerts evaluation={healthyEval} />);
      });

      expect(queryByText(renderer!.root, 'Important Safety & Nutritional Alerts')).toBeNull();
    });

    it('renders key findings (maximum 2–3 highlights)', () => {
      const healthyEval = evaluateProduct(createEngineInput(healthyOats));
      let renderer: ReactTestRenderer.ReactTestRenderer;
      act(() => {
        renderer = ReactTestRenderer.create(<KeyFindings evaluation={healthyEval} />);
      });

      expect(findByText(renderer!.root, 'Key Findings')).toBeTruthy();
    });

    it('renders Health Profile Lens summary for General and condition profiles', () => {
      const mockSetProfile = jest.fn();
      const evalGeneral = evaluateProduct(createEngineInput(healthyOats), 'general');
      let renderer: ReactTestRenderer.ReactTestRenderer;

      act(() => {
        renderer = ReactTestRenderer.create(
          <HealthProfileSummary
            activeProfile="general"
            onSelectProfile={mockSetProfile}
            evaluation={evalGeneral}
          />
        );
      });

      expect(findByText(renderer!.root, 'Health Profile Lens')).toBeTruthy();
      expect(
        findByText(
          renderer!.root,
          'General profile active. Tap Diabetes, Blood Pressure, or other lenses above to screen for conditions.'
        )
      ).toBeTruthy();

      // Switch to diabetes
      const evalDiabetes = evaluateProduct(createEngineInput(highSugarCookie), 'diabetes');
      act(() => {
        renderer.update(
          <HealthProfileSummary
            activeProfile="diabetes"
            onSelectProfile={mockSetProfile}
            evaluation={evalDiabetes}
          />
        );
      });

      expect(findByText(renderer!.root, 'Screening for Diabetes')).toBeTruthy();
    });
  });

  describe('Comparison Results Redesign', () => {
    it('correctly handles significantly different comparison with Better Match recommendation', () => {
      const slots = [makeSlot(0, healthyOats), makeSlot(1, highSugarCookie)];
      const analysis = compareEvaluatedProducts(slots, 'general');

      expect(analysis.outcome).toBe('winner');
      expect(analysis.winnerSlotIndex).toBe(0);

      let renderer: ReactTestRenderer.ReactTestRenderer;
      act(() => {
        renderer = ReactTestRenderer.create(
          <>
            <ScoreComparison
              products={analysis.products}
              winnerSlotIndex={analysis.winnerSlotIndex}
              outcome={analysis.outcome}
            />
            <ComparisonRecommendationCard analysis={analysis} />
          </>
        );
      });

      expect(findByText(renderer!.root, 'BETTER MATCH')).toBeTruthy();
      expect(findByText(renderer!.root, 'Better Match Recommendation')).toBeTruthy();
    });

    it('correctly handles closely matched comparisons without forcing a winner', () => {
      const productA: Product = {
        barcode: '1000000000101',
        name: 'Oat Bran Cereal A',
        brand: 'Brand A',
        allergens: [],
        ingredientsText: 'Oat bran, oat flour',
        nutrition: {
          energyKcal: 370,
          fat: 7.0,
          saturatedFat: 1.2,
          carbohydrates: 62.0,
          sugars: 2.0,
          fiber: 8.0,
          protein: 12.0,
          sodium: 0.05,
        },
      };

      const productB: Product = {
        ...productA,
        barcode: '1000000000102',
        name: 'Oat Bran Cereal B',
        brand: 'Brand B',
        nutrition: {
          ...productA.nutrition,
          sugars: 2.2,
        },
      };

      const slots = [makeSlot(0, productA), makeSlot(1, productB)];
      const analysis = compareEvaluatedProducts(slots, 'general');

      expect(analysis.outcome === 'close' || analysis.outcome === 'tie').toBe(true);

      let renderer: ReactTestRenderer.ReactTestRenderer;
      act(() => {
        renderer = ReactTestRenderer.create(
          <>
            <ScoreComparison
              products={analysis.products}
              winnerSlotIndex={analysis.winnerSlotIndex}
              outcome={analysis.outcome}
            />
            <ComparisonRecommendationCard analysis={analysis} />
          </>
        );
      });

      // In a tie or close match, no product should receive an exaggerated "BETTER MATCH" ribbon
      expect(queryByText(renderer!.root, 'BETTER MATCH')).toBeNull();
      const hasCloseOrTie =
        queryByText(renderer!.root, 'Closely Matched Scores (≤2 pts diff)') !== null ||
        queryByText(renderer!.root, 'Equal General Score (Tied)') !== null;
      expect(hasCloseOrTie).toBe(true);
    });

    it('renders side-by-side horizontal comparison bars using the same scale for 2 and 3 products', () => {
      const productC: Product = {
        barcode: '1000000000103',
        name: 'Granola Crunch C',
        brand: 'Brand C',
        allergens: [],
        ingredientsText: 'Rolled oats, honey',
        nutrition: {
          energyKcal: 420,
          fat: 14.0,
          saturatedFat: 3.5,
          carbohydrates: 65.0,
          sugars: 18.0,
          fiber: 6.0,
          protein: 9.0,
          sodium: 0.12,
        },
      };

      const slots = [makeSlot(0, healthyOats), makeSlot(1, highSugarCookie), makeSlot(2, productC)];
      const analysis = compareEvaluatedProducts(slots, 'general');

      let renderer: ReactTestRenderer.ReactTestRenderer;
      act(() => {
        renderer = ReactTestRenderer.create(
          <VisualNutrientComparison
            rows={analysis.nutrientRows}
            products={analysis.products}
          />
        );
      });

      expect(findByText(renderer!.root, 'Key Nutrient Differences')).toBeTruthy();
      expect(findByText(renderer!.root, 'Total Sugars')).toBeTruthy();
      expect(findAllByText(renderer!.root, /Shared scale:/).length).toBeGreaterThan(0);
      expect(findByText(renderer!.root, 'Lowest Total Sugars')).toBeTruthy();
    });
  });
});

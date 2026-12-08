import {
  parseScannedIngredients,
  cleanIngredientHeader,
  splitIngredientList,
} from '../../src/services/ocr/ingredientOcrParser';
import { parseScannedNutrition, normalizeTo100g } from '../../src/services/ocr/nutritionOcrParser';
import {
  deduplicateOverlappingText,
  recognizePackagingImage,
} from '../../src/services/ocr/ocrEngine';

describe('Packaging Scan OCR Parsers', () => {
  describe('Ingredient OCR Parser', () => {
    test('cleans ingredient header in various languages', () => {
      expect(cleanIngredientHeader('Ingredients: Sugar, Wheat Flour, Palm Oil')).toBe(
        'Sugar, Wheat Flour, Palm Oil',
      );
      expect(cleanIngredientHeader('Zutaten: Zucker, Weizenmehl, Palmöl')).toBe(
        'Zucker, Weizenmehl, Palmöl',
      );
      expect(cleanIngredientHeader('Ingrédients: Sucre, Farine de blé')).toBe(
        'Sucre, Farine de blé',
      );
    });

    test('splits nested bracketed sub-ingredients accurately while preserving order', () => {
      const text =
        'Wheat Flour (Wheat Flour, Calcium Carbonate, Iron, Niacin, Thiamin), Sugar, Palm Oil, Cocoa Mass, Salt.';
      const items = splitIngredientList(text);
      expect(items).toHaveLength(5);
      expect(items[0]).toContain('Wheat Flour (Wheat Flour');
      expect(items[1]).toBe('Sugar');
      expect(items[2]).toBe('Palm Oil');
      expect(items[3]).toBe('Cocoa Mass');
      expect(items[4]).toBe('Salt');
    });

    test('extracts bracketed sub-ingredients into SubIngredientGroup', () => {
      const text =
        'Ingredients: Chocolate (Cocoa Butter, Sugar, Whole Milk Powder), Wheat Flour, Salt.';
      const result = parseScannedIngredients(text);
      expect(result.ingredients[0]).toBe('Chocolate');
      expect(result.subIngredients).toHaveLength(1);
      expect(result.subIngredients[0]!.parent).toBe('Chocolate');
      expect(result.subIngredients[0]!.subIngredients).toEqual([
        'Cocoa Butter',
        'Sugar',
        'Whole Milk Powder',
      ]);
    });

    test('detects additive E-numbers and named additives from registry', () => {
      const text =
        'Ingredients: Water, Flavour Enhancer (E621), Colour (E150d), Titanium Dioxide, Preservative (Potassium Sorbate).';
      const result = parseScannedIngredients(text);
      const additiveCodes = result.additives.map((a) => a.code);
      expect(additiveCodes).toContain('E621');
      expect(additiveCodes).toContain('E150d');

      const additiveNames = result.additives.map((a) => a.name.toLowerCase());
      expect(additiveNames.some((n) => n.includes('titanium dioxide'))).toBe(true);
    });

    test('detects allergen declarations and allergens in list', () => {
      const text =
        'Ingredients: Rolled Oats, Peanuts, Milk Chocolate, Wheat Flakes. Contains: peanuts, milk, wheat. May contain tree nuts and sesame.';
      const result = parseScannedIngredients(text);
      expect(result.allergens).toContain('peanuts');
      expect(result.allergens).toContain('milk');
      expect(result.allergens).toContain('wheat');
      expect(result.precautionaryStatements.length).toBeGreaterThan(0);
      expect(result.precautionaryStatements[0]).toContain('May contain tree nuts and sesame');
    });

    test('extracts ingredient percentages and compound ingredients accurately', () => {
      const text =
        'Ingredients: Dark Chocolate (Cocoa Mass 54%, Sugar, Cocoa Butter), Hazelnuts (15%), Salt.';
      const result = parseScannedIngredients(text);
      expect(result.ingredients[0]).toBe('Dark Chocolate');
      expect(result.subIngredients).toHaveLength(1);
      expect(result.compoundIngredients).toContain('Dark Chocolate');
      expect(result.ingredientPercentages?.['Hazelnuts']).toBe(15);
    });

    test('classifies additives and functional groups into preservatives, colours, sweeteners, and emulsifiers', () => {
      const text =
        'Ingredients: Water, Sweetener: Aspartame, Preservative (Potassium Sorbate), Colour (E150d), Emulsifier (Soya Lecithin).';
      const result = parseScannedIngredients(text);
      expect(result.functionalGroups?.preservatives.length).toBeGreaterThan(0);
      expect(result.functionalGroups?.colours.length).toBeGreaterThan(0);
      expect(result.functionalGroups?.sweeteners.length).toBeGreaterThan(0);
      expect(result.functionalGroups?.emulsifiers.length).toBeGreaterThan(0);
    });

    test('identifies low confidence tokens with OCR artifact characters', () => {
      const text = 'Ingredients: Wh3at flour, sug4r, s@lt, p@lm oil, |~^garbled.';
      const result = parseScannedIngredients(text);
      const uncertain = result.wordConfidences.filter((w) => w.isUncertain);
      expect(uncertain.length).toBeGreaterThan(0);
      expect(result.confidenceLevel).not.toBe('high');
    });
  });

  describe('Nutrition Label OCR Parser', () => {
    test('extracts values for core 100g nutritional facts panel', () => {
      const text = `
        Nutrition Facts
        Typical values per 100g
        Energy 1980 kJ / 473 kcal
        Fat 21.0g
        of which saturates 9.5g
        Trans fat 0.1g
        Carbohydrate 63.0g
        of which sugars 29.0g
        Fibre 3.2g
        Protein 6.5g
        Salt 0.75g
      `;
      const result = parseScannedNutrition(text);
      expect(result.basis).toBe('per_100g');
      expect(result.values.energyKcal).toBe(473);
      expect(result.values.energyKj).toBe(1980);
      expect(result.values.fat).toBe(21);
      expect(result.values.saturatedFat).toBe(9.5);
      expect(result.values.transFat).toBe(0.1);
      expect(result.values.carbohydrates).toBe(63);
      expect(result.values.sugars).toBe(29);
      expect(result.values.fiber).toBe(3.2);
      expect(result.values.protein).toBe(6.5);
      expect(result.values.salt).toBe(0.75);
      expect(result.confidenceLevel).toBe('high');
      expect(result.missingFields).toHaveLength(0);
    });

    test('identifies per-100ml basis accurately for liquid beverages', () => {
      const text = `
        Nutrition Information
        Typical values per 100ml
        Energy 180 kJ / 42 kcal
        Total Fat 0g
        Carbohydrate 10.5g
        Sugars 10.5g
        Protein 0g
        Salt 0.02g
      `;
      const result = parseScannedNutrition(text);
      expect(result.basis).toBe('per_100ml');
      expect(result.values.energyKcal).toBe(42);
      expect(result.values.sugars).toBe(10.5);
      expect(result.isComparable).toBe(true);
    });

    test('detects per-serving basis and extracts serving size', () => {
      const text = `
        Nutrition Information
        Per serving (30g)
        Calories 120 kcal
        Total Fat 4.5g
        Saturated Fat 1.2g
        Carbohydrate 18g
        Sugars 8g
        Protein 2g
        Salt 0.15g
      `;
      const result = parseScannedNutrition(text);
      expect(result.basis).toBe('per_serving');
      expect(result.servingSize).toBe('30g');
      expect(result.servingWeightGrams).toBe(30);
      expect(result.isNormalized).toBe(true);
      // Normalized to 100g: 120 / 30 * 100 = 400 kcal
      expect(result.values.energyKcal).toBe(400);
      // 4.5 / 30 * 100 = 15g fat
      expect(result.values.fat).toBe(15);
    });

    test('does not normalize when serving weight is missing or unverified', () => {
      const values = {
        energyKcal: 150,
        fat: 5,
        sugars: 10,
      };
      const result = normalizeTo100g(values, undefined);
      expect(result.isNormalized).toBe(false);
      expect(result.isComparable).toBe(false);
      expect(result.normalized.energyKcal).toBe(150);
    });

    test('never assumes missing nutrients are zero', () => {
      const text = `
        Energy: 350 kcal
        Protein: 10g
        Carbohydrates: 60g
      `;
      const result = parseScannedNutrition(text);
      expect(result.values.energyKcal).toBe(350);
      expect(result.values.protein).toBe(10);
      expect(result.values.fat).toBeUndefined();
      expect(result.values.saturatedFat).toBeUndefined();
      expect(result.values.sugars).toBeUndefined();
      expect(result.missingFields).toContain('fat');
      expect(result.missingFields).toContain('saturatedFat');
      expect(result.missingFields).toContain('sugars');
      expect(result.confidenceLevel).not.toBe('high');
    });
  });

  describe('OCR Engine Processing & Deduplication', () => {
    test('deduplicates repeated lines across overlapping photos for long ingredient lists', () => {
      const section1 = `
        Wheat flour
        Sugar
        Palm oil
        Cocoa butter
      `.trim();

      const section2 = `
        Palm oil
        Cocoa butter
        Salt
        Soya lecithin
        Vanilla extract
      `.trim();

      const merged = deduplicateOverlappingText([section1, section2]);
      const lines = merged
        .split('\n')
        .map((l) => l.trim())
        .filter(Boolean);

      // Verify "Palm oil" and "Cocoa butter" are not duplicated
      const palmCount = lines.filter((l) => l.toLowerCase() === 'palm oil').length;
      const cocoaCount = lines.filter((l) => l.toLowerCase() === 'cocoa butter').length;
      expect(palmCount).toBe(1);
      expect(cocoaCount).toBe(1);
      expect(lines).toContain('Wheat flour');
      expect(lines).toContain('Vanilla extract');
    });

    test('recognizePackagingImage rejects empty image path safely', async () => {
      const result = await recognizePackagingImage('');
      expect(result.success).toBe(false);
      expect(result.error).toContain('Invalid or empty');
    });

    test('explains that OCR needs a custom native build when ML Kit is unavailable', async () => {
      const result = await recognizePackagingImage('file:///test-image.jpg');
      expect(result.success).toBe(false);
      expect(result.error).toContain('not available in Expo Go');
    });
  });
});

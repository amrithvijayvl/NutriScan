/**
 * NutriScan — Open Food Facts Mapper Tests
 */
import { mapRawToProduct } from '../../../src/services/openFoodFacts/mapper';
import type { RawProduct } from '../../../src/services/openFoodFacts/types';

describe('mapRawToProduct', () => {
  const BARCODE = '3017620422003';

  const fullRawProduct: RawProduct = {
    code: '3017620422003',
    product_name: 'Nutella',
    brands: 'Nutella, Ferrero',
    quantity: '400 g',
    image_front_url: 'https://images.openfoodfacts.org/images/products/front.jpg',
    image_url: 'https://images.openfoodfacts.org/images/products/image.jpg',
    ingredients_text: 'Sugar, palm oil, hazelnuts 13%, cocoa 7.4%',
    allergens: 'milk, nuts, soybeans',
    allergens_tags: ['en:milk', 'en:nuts', 'en:soybeans'],
    nutriments: {
      'energy-kcal_100g': 539,
      'energy-kj_100g': 2252,
      fat_100g: 30.9,
      'saturated-fat_100g': 10.6,
      carbohydrates_100g: 57.5,
      sugars_100g: 56.3,
      fiber_100g: 0,
      proteins_100g: 6.3,
      salt_100g: 0.107,
      sodium_100g: 0.0428,
    },
    nutriscore_grade: 'e',
    nutriscore_score: 31,
    nova_group: 4,
    ecoscore_grade: 'unknown',
    nutrition_grades: 'e',
    nutrient_levels: {
      fat: 'high',
      salt: 'low',
      'saturated-fat': 'high',
      sugars: 'high',
    },
  };

  it('maps a complete product correctly', () => {
    const product = mapRawToProduct(fullRawProduct, BARCODE);

    expect(product.barcode).toBe('3017620422003');
    expect(product.name).toBe('Nutella');
    expect(product.brand).toBe('Nutella, Ferrero');
    expect(product.quantity).toBe('400 g');
    expect(product.imageUrl).toBe('https://images.openfoodfacts.org/images/products/front.jpg');
    expect(product.ingredientsText).toBe('Sugar, palm oil, hazelnuts 13%, cocoa 7.4%');
  });

  it('maps nutrition data correctly', () => {
    const product = mapRawToProduct(fullRawProduct, BARCODE);

    expect(product.nutrition?.energyKcal).toBe(539);
    expect(product.nutrition?.fat).toBe(30.9);
    expect(product.nutrition?.saturatedFat).toBe(10.6);
    expect(product.nutrition?.carbohydrates).toBe(57.5);
    expect(product.nutrition?.sugars).toBe(56.3);
    expect(product.nutrition?.protein).toBe(6.3);
    expect(product.nutrition?.salt).toBe(0.107);
    expect(product.nutrition?.sodium).toBe(0.0428);
  });

  it('maps allergen tags to human-readable strings', () => {
    const product = mapRawToProduct(fullRawProduct, BARCODE);

    expect(product.allergens).toEqual(['Milk', 'Nuts', 'Soybeans']);
  });

  it('maps scores correctly', () => {
    const product = mapRawToProduct(fullRawProduct, BARCODE);

    expect(product.nutriScoreGrade).toBe('e');
    expect(product.novaGroup).toBe(4);
    // ecoscore_grade is 'unknown' which should map to undefined
    expect(product.ecoScoreGrade).toBeUndefined();
  });

  it('handles missing product_name', () => {
    const raw: RawProduct = { ...fullRawProduct, product_name: undefined };
    const product = mapRawToProduct(raw, BARCODE);
    expect(product.name).toBeUndefined();
  });

  it('handles missing brands', () => {
    const raw: RawProduct = { ...fullRawProduct, brands: undefined };
    const product = mapRawToProduct(raw, BARCODE);
    expect(product.brand).toBeUndefined();
  });

  it('handles missing quantity', () => {
    const raw: RawProduct = { ...fullRawProduct, quantity: undefined };
    const product = mapRawToProduct(raw, BARCODE);
    expect(product.quantity).toBeUndefined();
  });

  it('falls back to image_url if image_front_url is missing', () => {
    const raw: RawProduct = { ...fullRawProduct, image_front_url: undefined };
    const product = mapRawToProduct(raw, BARCODE);
    expect(product.imageUrl).toBe('https://images.openfoodfacts.org/images/products/image.jpg');
  });

  it('handles missing image URLs', () => {
    const raw: RawProduct = { ...fullRawProduct, image_front_url: undefined, image_url: undefined };
    const product = mapRawToProduct(raw, BARCODE);
    expect(product.imageUrl).toBeUndefined();
  });

  it('handles missing ingredients', () => {
    const raw: RawProduct = { ...fullRawProduct, ingredients_text: undefined };
    const product = mapRawToProduct(raw, BARCODE);
    expect(product.ingredientsText).toBeUndefined();
  });

  it('handles missing allergens', () => {
    const raw: RawProduct = { ...fullRawProduct, allergens_tags: undefined };
    const product = mapRawToProduct(raw, BARCODE);
    expect(product.allergens).toEqual([]);
  });

  it('handles empty allergens array', () => {
    const raw: RawProduct = { ...fullRawProduct, allergens_tags: [] };
    const product = mapRawToProduct(raw, BARCODE);
    expect(product.allergens).toEqual([]);
  });

  it('handles missing nutriments', () => {
    const raw: RawProduct = { ...fullRawProduct, nutriments: undefined };
    const product = mapRawToProduct(raw, BARCODE);
    expect(product.nutrition).toBeUndefined();
  });

  it('handles missing nutriscore', () => {
    const raw: RawProduct = { ...fullRawProduct, nutriscore_grade: undefined, nutrition_grades: undefined };
    const product = mapRawToProduct(raw, BARCODE);
    expect(product.nutriScoreGrade).toBeUndefined();
  });

  it('handles missing nova_group', () => {
    const raw: RawProduct = { ...fullRawProduct, nova_group: undefined };
    const product = mapRawToProduct(raw, BARCODE);
    expect(product.novaGroup).toBeUndefined();
  });

  it('handles invalid nutriscore grade', () => {
    const raw: RawProduct = { ...fullRawProduct, nutriscore_grade: 'z' as string };
    const product = mapRawToProduct(raw, BARCODE);
    // Should fall back to nutrition_grades
    expect(product.nutriScoreGrade).toBe('e');
  });

  it('handles invalid nova_group value', () => {
    const raw: RawProduct = { ...fullRawProduct, nova_group: 5 as number };
    const product = mapRawToProduct(raw, BARCODE);
    expect(product.novaGroup).toBeUndefined();
  });

  it('strips HTML tags from ingredients text', () => {
    const raw: RawProduct = {
      ...fullRawProduct,
      ingredients_text: 'Sugar, <b>palm oil</b>, hazelnuts <em>13%</em>',
    };
    const product = mapRawToProduct(raw, BARCODE);
    expect(product.ingredientsText).toBe('Sugar, palm oil, hazelnuts 13%');
  });

  it('uses fallback barcode when code is missing from raw data', () => {
    const raw: RawProduct = { ...fullRawProduct, code: undefined };
    const product = mapRawToProduct(raw, BARCODE);
    expect(product.barcode).toBe(BARCODE);
  });

  it('handles empty string fields', () => {
    const raw: RawProduct = {
      ...fullRawProduct,
      product_name: '',
      brands: '   ',
      quantity: '',
    };
    const product = mapRawToProduct(raw, BARCODE);
    expect(product.name).toBeUndefined();
    expect(product.brand).toBeUndefined();
    expect(product.quantity).toBeUndefined();
  });

  it('handles hyphenated allergen tags', () => {
    const raw: RawProduct = {
      ...fullRawProduct,
      allergens_tags: ['en:tree-nuts', 'en:peanuts'],
    };
    const product = mapRawToProduct(raw, BARCODE);
    expect(product.allergens).toEqual(['Tree Nuts', 'Peanuts']);
  });

  it('handles completely empty raw product', () => {
    const raw: RawProduct = {};
    const product = mapRawToProduct(raw, BARCODE);

    expect(product.barcode).toBe(BARCODE);
    expect(product.name).toBeUndefined();
    expect(product.brand).toBeUndefined();
    expect(product.imageUrl).toBeUndefined();
    expect(product.ingredientsText).toBeUndefined();
    expect(product.allergens).toEqual([]);
    expect(product.nutrition).toBeUndefined();
    expect(product.nutriScoreGrade).toBeUndefined();
    expect(product.novaGroup).toBeUndefined();
    expect(product.ecoScoreGrade).toBeUndefined();
  });
});

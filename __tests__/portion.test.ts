import { parseAmount, toPositiveNumber } from '../src/utils/amount';
import { describePackSizeGap, resolvePortion } from '../src/features/portion/portion';
import { mapRawToProduct } from '../src/services/openFoodFacts/mapper';
import type { Product } from '../src/services/openFoodFacts';

const nutrition = { energyKcal: 530, sugars: 56, fat: 30, saturatedFat: 18, salt: 0.25, protein: 7 };

function product(extra: Partial<Product>): Product {
  return { barcode: '1234567890123', name: 'P', allergens: [], nutrition, ...extra };
}

describe('amount parsing', () => {
  it('parses grams, kilograms, ml and litres', () => {
    expect(parseAmount('1 finger (20.7 g)')).toEqual({ value: 20.7, unit: 'g' });
    expect(parseAmount('1.5 kg')).toEqual({ value: 1500, unit: 'g' });
    expect(parseAmount('330ml')).toEqual({ value: 330, unit: 'ml' });
    expect(parseAmount('1,5 L')).toEqual({ value: 1500, unit: 'ml' });
  });
  it('refuses multipacks and junk instead of guessing', () => {
    expect(parseAmount('6 x 50 g')).toBeUndefined();
    expect(parseAmount('one bar')).toBeUndefined();
    expect(parseAmount(undefined)).toBeUndefined();
  });
  it('accepts numeric strings but not zero or negatives', () => {
    expect(toPositiveNumber('20.7')).toBe(20.7);
    expect(toPositiveNumber(0)).toBeUndefined();
    expect(toPositiveNumber('abc')).toBeUndefined();
  });
});

describe('mapper serving fields', () => {
  it('maps serving and pack from OFF fields', () => {
    const p = mapRawToProduct(
      { serving_size: '1 finger (20.7 g)', serving_quantity: '20.7', product_quantity: 200, quantity: '200 g' },
      '1234567890123',
    );
    expect(p.servingAmount).toBe(20.7);
    expect(p.packAmount).toBe(200);
    expect(p.amountUnit).toBe('g');
  });
  it('leaves everything undefined when there is no serving data', () => {
    const p = mapRawToProduct({ product_name: 'x' }, '1234567890123');
    expect(p.servingAmount).toBeUndefined();
    expect(p.packAmount).toBeUndefined();
    expect(p.amountUnit).toBeUndefined();
  });
});

describe('resolvePortion (automatic, no user input)', () => {
  it('uses the label serving and scales nutrients from per-100 g', () => {
    const portion = resolvePortion(product({ servingAmount: 20, packAmount: 200, amountUnit: 'g' }))!;
    expect(portion.kind).toBe('serving');
    expect(portion.servingsPerPack).toBe(10);
    const sugar = portion.nutrients.find((n) => n.key === 'sugars')!;
    expect(sugar.value).toBe(11.2);
    expect(sugar.dailyPercent).toBe(12);
    expect(sugar.isHigh).toBe(false);
  });

  it('falls back to the whole pack for a single-serve bar', () => {
    const portion = resolvePortion(product({ packAmount: 40, amountUnit: 'g' }))!;
    expect(portion.kind).toBe('pack');
    expect(portion.heading).toContain('40 g');
    expect(portion.nutrients.find((n) => n.key === 'sugars')!.value).toBe(22.4);
  });

  it('shows nothing for a big pack without a serving size (no guessing)', () => {
    expect(resolvePortion(product({ packAmount: 500, amountUnit: 'g' }))).toBeNull();
    expect(resolvePortion(product({}))).toBeNull();
  });

  it('flags a portion that is a large share of the daily reference', () => {
    const portion = resolvePortion(product({ packAmount: 100, amountUnit: 'g' }))!;
    expect(portion.nutrients.find((n) => n.key === 'saturatedFat')!.isHigh).toBe(true);
  });

  it('omits unavailable nutrients instead of showing zero', () => {
    const portion = resolvePortion(
      product({ nutrition: { sugars: 10 }, packAmount: 50, amountUnit: 'g' }),
    )!;
    expect(portion.nutrients.map((n) => n.key)).toEqual(['sugars']);
  });

  it('ignores a serving larger than the pack (bad data)', () => {
    const portion = resolvePortion(product({ servingAmount: 300, packAmount: 40, amountUnit: 'g' }))!;
    expect(portion.kind).toBe('pack');
  });
});

describe('describePackSizeGap', () => {
  it('explains a large size difference automatically', () => {
    const msg = describePackSizeGap([
      product({ name: 'Dairy Milk', packAmount: 40, amountUnit: 'g' }),
      product({ name: 'KitKat box', packAmount: 320, amountUnit: 'g' }),
    ]);
    expect(msg).toContain('KitKat box is about 8× larger than Dairy Milk');
  });
  it('stays silent for similar sizes or missing data', () => {
    expect(
      describePackSizeGap([
        product({ packAmount: 100, amountUnit: 'g' }),
        product({ packAmount: 150, amountUnit: 'g' }),
      ]),
    ).toBeNull();
    expect(describePackSizeGap([product({}), product({ packAmount: 40, amountUnit: 'g' })])).toBeNull();
  });
});

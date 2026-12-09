/**
 * NutriScan — Portion layer ("what you would actually eat")
 *
 * Scores stay per 100 g / 100 ml (the only fair basis for comparing a single
 * bar with a family box). This layer is DISPLAY ONLY and needs no user input:
 * it picks the portion automatically.
 *
 *   1. A label serving size, when the data has one       -> "serving"
 *   2. Otherwise the whole pack, when it is a single-
 *      serve size (<= 100 g or <= 500 ml)                -> "pack"
 *   3. Otherwise nothing. We never guess a portion.
 */
import type { Product, NutritionInfo } from '../../services/openFoodFacts';
import type { AmountUnit } from '../../utils/amount';

/** Packs up to this size are treated as eaten in one go. */
export const SINGLE_SERVE_MAX: Readonly<Record<AmountUnit, number>> = { g: 100, ml: 500 };

/**
 * Daily reference values (adult, 2,000 kcal diet) — the EU Reference Intakes
 * printed on most food labels. Kept in one place so they are easy to change.
 */
export const DAILY_REFERENCE = {
  energyKcal: 2000,
  fat: 70,
  saturatedFat: 20,
  sugars: 90,
  salt: 6,
} as const;

/** A single portion at or above this share of a daily reference is flagged. */
export const HIGH_PORTION_PERCENT = 25;

/** Servings per pack are only shown from this value up. */
const MIN_SERVINGS_TO_SHOW = 2;
/** Ignore implausible serving sizes. */
const MAX_SERVING_AMOUNT = 1000;

export type PortionNutrientKey = 'energyKcal' | 'sugars' | 'fat' | 'saturatedFat' | 'salt' | 'protein';

export interface PortionNutrient {
  readonly key: PortionNutrientKey;
  readonly label: string;
  readonly unit: 'kcal' | 'g';
  /** Absolute amount in this portion. */
  readonly value: number;
  /** Share of the daily reference, when one exists. */
  readonly dailyPercent: number | null;
  readonly isHigh: boolean;
}

export interface Portion {
  readonly kind: 'serving' | 'pack';
  readonly amount: number;
  readonly unit: AmountUnit;
  /** Heading shown to the user, e.g. "In one serving (20.7 g)". */
  readonly heading: string;
  /** Serving size as printed on the pack, when available. */
  readonly servingText?: string;
  /** Whole-pack size, e.g. "40 g". */
  readonly packText?: string;
  readonly servingsPerPack?: number;
  readonly nutrients: readonly PortionNutrient[];
}

function formatAmount(amount: number, unit: AmountUnit): string {
  const rounded = Math.round(amount * 10) / 10;
  return `${rounded} ${unit}`;
}

function round(value: number, decimals: number): number {
  const f = 10 ** decimals;
  return Math.round(value * f) / f;
}

function saltPer100(nutrition: NutritionInfo): number | undefined {
  if (nutrition.salt !== undefined) return nutrition.salt;
  // sodium (g) x 2.5 = salt (g); only used when salt itself is missing.
  return nutrition.sodium !== undefined ? nutrition.sodium * 2.5 : undefined;
}

function buildNutrients(nutrition: NutritionInfo, amount: number): PortionNutrient[] {
  const factor = amount / 100;
  const per100: ReadonlyArray<{
    key: PortionNutrientKey;
    label: string;
    unit: 'kcal' | 'g';
    value: number | undefined;
    decimals: number;
    reference?: number;
  }> = [
    { key: 'energyKcal', label: 'Energy', unit: 'kcal', value: nutrition.energyKcal, decimals: 0, reference: DAILY_REFERENCE.energyKcal },
    { key: 'sugars', label: 'Sugar', unit: 'g', value: nutrition.sugars, decimals: 1, reference: DAILY_REFERENCE.sugars },
    { key: 'fat', label: 'Fat', unit: 'g', value: nutrition.fat, decimals: 1, reference: DAILY_REFERENCE.fat },
    { key: 'saturatedFat', label: 'Saturated fat', unit: 'g', value: nutrition.saturatedFat, decimals: 1, reference: DAILY_REFERENCE.saturatedFat },
    { key: 'salt', label: 'Salt', unit: 'g', value: saltPer100(nutrition), decimals: 2, reference: DAILY_REFERENCE.salt },
    { key: 'protein', label: 'Protein', unit: 'g', value: nutrition.protein, decimals: 1 },
  ];

  // Missing nutrients are omitted — never shown as zero.
  return per100
    .filter((row) => row.value !== undefined)
    .map((row) => {
      const value = round((row.value as number) * factor, row.decimals);
      const dailyPercent =
        row.reference !== undefined ? Math.round((value / row.reference) * 100) : null;
      return {
        key: row.key,
        label: row.label,
        unit: row.unit,
        value,
        dailyPercent,
        // Energy and protein are informational; only the "limit" nutrients flag.
        isHigh:
          dailyPercent !== null &&
          row.key !== 'energyKcal' &&
          dailyPercent >= HIGH_PORTION_PERCENT,
      };
    });
}

/** Chooses the portion automatically. Returns null when nothing reliable exists. */
export function resolvePortion(product: Product): Portion | null {
  const { nutrition, amountUnit } = product;
  if (!nutrition || !amountUnit) return null;

  const serving =
    product.servingAmount !== undefined &&
    product.servingAmount > 0 &&
    product.servingAmount <= MAX_SERVING_AMOUNT &&
    (product.packAmount === undefined || product.servingAmount <= product.packAmount)
      ? product.servingAmount
      : undefined;
  const pack = product.packAmount;

  const packText = pack !== undefined ? formatAmount(pack, amountUnit) : undefined;

  if (serving !== undefined) {
    const nutrients = buildNutrients(nutrition, serving);
    if (nutrients.length === 0) return null;
    const rawServings = pack !== undefined ? pack / serving : undefined;
    const servingsPerPack =
      rawServings !== undefined && round(rawServings, 1) >= MIN_SERVINGS_TO_SHOW
        ? round(rawServings, 1)
        : undefined;
    return {
      kind: 'serving',
      amount: serving,
      unit: amountUnit,
      heading: `In one serving (${formatAmount(serving, amountUnit)})`,
      servingText: product.servingSizeText,
      packText,
      servingsPerPack,
      nutrients,
    };
  }

  if (pack !== undefined && pack <= SINGLE_SERVE_MAX[amountUnit]) {
    const nutrients = buildNutrients(nutrition, pack);
    if (nutrients.length === 0) return null;
    return {
      kind: 'pack',
      amount: pack,
      unit: amountUnit,
      heading: `If you eat the whole pack (${formatAmount(pack, amountUnit)})`,
      packText,
      nutrients,
    };
  }

  return null;
}

/**
 * One automatic sentence when compared packs differ a lot in size, so a
 * single bar vs a big box is understood without the user doing anything.
 */
export function describePackSizeGap(products: readonly Product[]): string | null {
  const sized = products.filter(
    (p): p is Product & { packAmount: number; amountUnit: AmountUnit } =>
      p.packAmount !== undefined && p.amountUnit !== undefined,
  );
  if (sized.length < 2) return null;

  const unit = sized[0]!.amountUnit;
  if (!sized.every((p) => p.amountUnit === unit)) return null;

  const sorted = [...sized].sort((a, b) => a.packAmount - b.packAmount);
  const smallest = sorted[0]!;
  const largest = sorted[sorted.length - 1]!;
  const ratio = largest.packAmount / smallest.packAmount;
  if (ratio < 3) return null;

  const largeName = largest.name ?? 'One product';
  const smallName = smallest.name ?? 'the smallest product';
  return `${largeName} is about ${Math.round(ratio)}× larger than ${smallName}. Scores compare per 100 ${unit}, so pack size does not change them.`;
}

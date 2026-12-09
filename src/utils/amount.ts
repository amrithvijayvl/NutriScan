/**
 * NutriScan — Amount parsing ("20.7 g", "1.5 L", "330ml")
 *
 * Normalises to grams or millilitres. Returns undefined for anything that is
 * not a single, clear amount (e.g. multipacks like "6 x 50 g") — we never
 * guess.
 */
export type AmountUnit = 'g' | 'ml';

export interface Amount {
  readonly value: number;
  readonly unit: AmountUnit;
}

const UNIT_FACTORS: Readonly<Record<string, { unit: AmountUnit; factor: number }>> = {
  g: { unit: 'g', factor: 1 },
  gm: { unit: 'g', factor: 1 },
  gr: { unit: 'g', factor: 1 },
  gram: { unit: 'g', factor: 1 },
  grams: { unit: 'g', factor: 1 },
  kg: { unit: 'g', factor: 1000 },
  ml: { unit: 'ml', factor: 1 },
  cl: { unit: 'ml', factor: 10 },
  l: { unit: 'ml', factor: 1000 },
  ltr: { unit: 'ml', factor: 1000 },
  litre: { unit: 'ml', factor: 1000 },
  litres: { unit: 'ml', factor: 1000 },
  liter: { unit: 'ml', factor: 1000 },
  liters: { unit: 'ml', factor: 1000 },
};

const AMOUNT_PATTERN = /(\d+(?:[.,]\d+)?)\s*(kg|grams?|gm|gr|g|ml|cl|litres?|liters?|ltr|l)\b/gi;
const MULTIPACK_PATTERN = /\d\s*[x×*]\s*\d/i;

/** Accepts numbers and numeric strings (Open Food Facts returns both). */
export function toPositiveNumber(value: unknown): number | undefined {
  const n = typeof value === 'string' ? Number(value.replace(',', '.')) : value;
  return typeof n === 'number' && Number.isFinite(n) && n > 0 ? n : undefined;
}

/** First clear amount in the text, e.g. "1 finger (20.7 g)" => 20.7 g. */
export function parseAmount(text: string | undefined): Amount | undefined {
  if (!text || MULTIPACK_PATTERN.test(text)) return undefined;
  AMOUNT_PATTERN.lastIndex = 0;
  const match = AMOUNT_PATTERN.exec(text);
  if (!match) return undefined;
  const value = toPositiveNumber(match[1]);
  const spec = UNIT_FACTORS[match[2]!.toLowerCase()];
  if (value === undefined || !spec) return undefined;
  return { value: Math.round(value * spec.factor * 100) / 100, unit: spec.unit };
}

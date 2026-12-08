/**
 * NutriScan — Nutrition Label OCR Parser
 *
 * Extracts nutritional facts from scanned packaging labels:
 *  - Distinguishes per-100g / per-100ml vs per-serving values
 *  - Extracts serving size statements (e.g. "Serving size: 30g", "Per bar (45g)")
 *  - Normalizes per-serving to per-100g ONLY if serving weight is verified
 *  - Never assumes missing values are 0
 *  - Computes field-level and overall confidence scores
 */
import type { NutritionInfo } from '../openFoodFacts/types';
import type {
  ParsedNutritionScan,
  NutritionBasis,
  OCRConfidenceLevel,
} from './types';

/** Regex helper to find numeric value for a nutrient pattern */
function extractNutrientValue(text: string, patterns: RegExp[]): { value?: number; rawMatch?: string } {
  for (const pattern of patterns) {
    const match = text.match(pattern);
    if (match && match[1]) {
      const cleaned = match[1].replace(',', '.').trim();
      const num = parseFloat(cleaned);
      if (!isNaN(num)) {
        return { value: num, rawMatch: match[0] };
      }
    }
  }
  return {};
}

/** Extract serving size string and numeric weight in grams or ml */
export function extractServingSize(text: string): { servingSize?: string; servingWeightGrams?: number } {
  const servingPatterns = [
    /(?:serving size|serving|portion|per portion|per serving)\s*(?::|-)?\s*\(?(?:about\s*)?([0-9]+(?:\.[0-9]+)?\s*(?:g|ml|oz))\)?/i,
    /(?:one bar|per piece|per biscuit|per pack)\s*\(?(?:about\s*)?([0-9]+(?:\.[0-9]+)?\s*(?:g|ml))\)?/i,
    /\(([0-9]+(?:\.[0-9]+)?\s*(?:g|ml))\s*serving\)/i,
  ];

  for (const pattern of servingPatterns) {
    const match = text.match(pattern);
    if (match && match[1]) {
      const raw = match[1].trim();
      const numMatch = raw.match(/([0-9]+(?:\.[0-9]+)?)/);
      if (numMatch && numMatch[1]) {
        let grams = parseFloat(numMatch[1]);
        if (/oz/i.test(raw)) {
          grams = Math.round(grams * 28.3495);
        }
        return {
          servingSize: raw,
          servingWeightGrams: grams,
        };
      }
    }
  }

  return {};
}

/** Detect if table text is primarily per-serving, per-100g or per-100ml */
export function detectNutritionBasis(text: string): NutritionBasis {
  const lower = text.toLowerCase();
  const per100mlCount = (lower.match(/100\s*ml\b/g) || []).length;
  const per100gCount = (lower.match(/100\s*g\b/g) || []).length;
  const perServingCount = (lower.match(/serving|portion|per pack|per bar|per bottle/g) || []).length;

  if (per100mlCount > 0 && per100mlCount >= per100gCount && per100mlCount >= perServingCount) {
    return 'per_100ml';
  }
  if (per100gCount >= perServingCount && per100gCount > 0) {
    return 'per_100g';
  }
  if (perServingCount > per100gCount) {
    return 'per_serving';
  }
  return 'per_100g'; // Default
}

/**
 * Normalizes per-serving values to per-100g using verified serving weight in grams.
 * If serving weight is not provided, returns original values without guessing.
 */
export function normalizeTo100g(
  values: NutritionInfo,
  servingWeightGrams?: number,
): { normalized: NutritionInfo; isNormalized: boolean; isComparable: boolean } {
  if (!servingWeightGrams || servingWeightGrams <= 0) {
    return {
      normalized: values,
      isNormalized: false,
      isComparable: false,
    };
  }

  const factor = 100 / servingWeightGrams;
  const normalized: Record<string, number | undefined> = {};

  const keys = Object.keys(values) as (keyof NutritionInfo)[];
  for (const key of keys) {
    const val = values[key];
    if (val !== undefined && typeof val === 'number') {
      normalized[key] = Math.round(val * factor * 10) / 10;
    }
  }

  return {
    normalized: normalized as NutritionInfo,
    isNormalized: true,
    isComparable: true,
  };
}

/**
 * Main parser entry: parses raw nutrition table OCR text.
 */
export function parseScannedNutrition(rawText: string): ParsedNutritionScan {
  const lines = rawText.split('\n').map((l) => l.trim()).filter(Boolean);
  const fullText = lines.join(' ');

  const basis = detectNutritionBasis(fullText);
  const { servingSize, servingWeightGrams } = extractServingSize(fullText);

  // Patterns for each nutrient
  const energyKcalRes = extractNutrientValue(fullText, [
    /(?:energy|calories|calorific value)[^0-9\n]*?([0-9]+(?:\.[0-9]+)?)\s*kcal/i,
    /([0-9]+(?:\.[0-9]+)?)\s*kcal/i,
    /(?:calories|energy)\s*[:=]?\s*([0-9]+(?:\.[0-9]+)?)/i,
  ]);

  const energyKjRes = extractNutrientValue(fullText, [
    /(?:energy)[^0-9\n]*?([0-9]+(?:\.[0-9]+)?)\s*kJ/i,
    /([0-9]+(?:\.[0-9]+)?)\s*kJ/i,
  ]);

  const fatRes = extractNutrientValue(fullText, [
    /(?:total\s+fat|fat)[^0-9\n]*?([0-9]+(?:\.[0-9]+)?)\s*g/i,
    /(?:fat)\s*[:=]?\s*([0-9]+(?:\.[0-9]+)?)/i,
  ]);

  const satFatRes = extractNutrientValue(fullText, [
    /(?:saturated\s+fat|saturates|of\s+which\s+saturates|saturated)[^0-9\n]*?([0-9]+(?:\.[0-9]+)?)\s*g/i,
    /(?:sat\s*fat)\s*[:=]?\s*([0-9]+(?:\.[0-9]+)?)/i,
  ]);

  const transFatRes = extractNutrientValue(fullText, [
    /(?:trans\s+fat|trans\s+fatty\s+acids)[^0-9\n]*?([0-9]+(?:\.[0-9]+)?)\s*g/i,
    /(?:trans)\s*[:=]?\s*([0-9]+(?:\.[0-9]+)?)/i,
  ]);

  const carbsRes = extractNutrientValue(fullText, [
    /(?:total\s+carbohydrates?|carbohydrates?|carbs)[^0-9\n]*?([0-9]+(?:\.[0-9]+)?)\s*g/i,
    /(?:carbohydrate)\s*[:=]?\s*([0-9]+(?:\.[0-9]+)?)/i,
  ]);

  const sugarsRes = extractNutrientValue(fullText, [
    /(?:total\s+sugars?|of\s+which\s+sugars?|sugars?)[^0-9\n]*?([0-9]+(?:\.[0-9]+)?)\s*g/i,
    /(?:sugars?)\s*[:=]?\s*([0-9]+(?:\.[0-9]+)?)/i,
  ]);

  const addedSugarsRes = extractNutrientValue(fullText, [
    /(?:includes|added\s+sugars?)[^0-9\n]*?([0-9]+(?:\.[0-9]+)?)\s*g/i,
  ]);

  const proteinRes = extractNutrientValue(fullText, [
    /(?:protein|proteins)[^0-9\n]*?([0-9]+(?:\.[0-9]+)?)\s*g/i,
    /(?:protein)\s*[:=]?\s*([0-9]+(?:\.[0-9]+)?)/i,
  ]);

  const fiberRes = extractNutrientValue(fullText, [
    /(?:dietary\s+fib(?:er|re)|fib(?:er|re))[^0-9\n]*?([0-9]+(?:\.[0-9]+)?)\s*g/i,
    /(?:fib(?:er|re))\s*[:=]?\s*([0-9]+(?:\.[0-9]+)?)/i,
  ]);

  const saltRes = extractNutrientValue(fullText, [
    /(?:salt)[^0-9\n]*?([0-9]+(?:\.[0-9]+)?)\s*g/i,
    /(?:salt)\s*[:=]?\s*([0-9]+(?:\.[0-9]+)?)/i,
  ]);

  const sodiumRes = extractNutrientValue(fullText, [
    /(?:sodium)[^0-9\n]*?([0-9]+(?:\.[0-9]+)?)\s*(?:mg|g)/i,
    /(?:sodium)\s*[:=]?\s*([0-9]+(?:\.[0-9]+)?)/i,
  ]);

  // Handle sodium unit (if mg, keep as mg; if g, convert to g)
  let sodiumValue = sodiumRes.value;
  if (sodiumRes.rawMatch && /mg/i.test(sodiumRes.rawMatch) && sodiumValue !== undefined) {
    // If text specifically had mg, convert to grams for NutritionInfo standard or keep as is
    // In our NutritionInfo, sodium is in grams (OFf convention is g/100g)
    sodiumValue = sodiumValue / 1000;
  }

  const rawValues: NutritionInfo = {
    energyKcal: energyKcalRes.value,
    energyKj: energyKjRes.value,
    fat: fatRes.value,
    saturatedFat: satFatRes.value,
    transFat: transFatRes.value,
    carbohydrates: carbsRes.value,
    sugars: sugarsRes.value,
    addedSugars: addedSugarsRes.value,
    protein: proteinRes.value,
    fiber: fiberRes.value,
    salt: saltRes.value,
    sodium: sodiumValue,
  };

  // If salt is present but sodium is missing, calculate sodium = salt / 2.5
  if (rawValues.salt !== undefined && rawValues.sodium === undefined) {
    (rawValues as any).sodium = Math.round((rawValues.salt / 2.5) * 100) / 100;
  }

  // Check missing core nutrients
  const coreFields: (keyof NutritionInfo)[] = [
    'energyKcal',
    'fat',
    'saturatedFat',
    'carbohydrates',
    'sugars',
    'protein',
    'salt',
  ];
  const missingFields: string[] = [];
  const fieldConfidences: Record<string, number> = {};

  for (const field of coreFields) {
    if (rawValues[field] === undefined) {
      missingFields.push(field);
      fieldConfidences[field] = 0;
    } else {
      fieldConfidences[field] = 95;
    }
  }

  // Calculate overall confidence based on core field completeness and logical relations
  const foundCount = coreFields.length - missingFields.length;
  let overallConfidence = Math.round((foundCount / coreFields.length) * 100);

  // Check logical impossible relations (penalize confidence if OCR produced impossible numbers)
  if (
    rawValues.saturatedFat !== undefined &&
    rawValues.fat !== undefined &&
    rawValues.saturatedFat > rawValues.fat
  ) {
    overallConfidence = Math.max(20, overallConfidence - 30);
  }

  if (
    rawValues.sugars !== undefined &&
    rawValues.carbohydrates !== undefined &&
    rawValues.sugars > rawValues.carbohydrates
  ) {
    overallConfidence = Math.max(20, overallConfidence - 20);
  }

  let confidenceLevel: OCRConfidenceLevel = 'high';
  if (overallConfidence < 60) {
    confidenceLevel = 'low';
  } else if (overallConfidence < 80) {
    confidenceLevel = 'medium';
  }

  // Handle normalization if per-serving and servingWeightGrams is available
  let finalValues = rawValues;
  let isNormalized = false;
  let isComparable = basis === 'per_100g' || basis === 'per_100ml';

  if (basis === 'per_serving' && servingWeightGrams) {
    const norm = normalizeTo100g(rawValues, servingWeightGrams);
    finalValues = norm.normalized;
    isNormalized = norm.isNormalized;
    isComparable = norm.isComparable;
  }

  return {
    rawText,
    values: finalValues,
    basis,
    servingSize,
    servingWeightGrams,
    isNormalized,
    isComparable,
    missingFields,
    fieldConfidences,
    overallConfidence,
    confidenceLevel,
  };
}

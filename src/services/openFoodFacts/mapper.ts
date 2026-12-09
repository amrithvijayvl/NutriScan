/**
 * NutriScan — Open Food Facts Data Mapper
 *
 * Safely transforms raw API response data into our clean Product model.
 * Every field is treated as potentially missing or malformed.
 * Never invents data — missing fields remain undefined.
 */
import type {
  RawProduct,
  Product,
  NutritionInfo,
  NutrientLevels,
  NutriScoreGrade,
  NovaGroup,
  EcoScoreGrade,
} from './types';
import { parseAmount, toPositiveNumber, type AmountUnit } from '../../utils/amount';

/** Strip simple HTML tags from a string (safety measure) */
function stripHtmlTags(text: string): string {
  return text.replace(/<[^>]*>/g, '');
}

/** Trim and clean a string field. Returns undefined for empty/invalid values. */
function cleanString(value: unknown): string | undefined {
  if (typeof value !== 'string') return undefined;
  const cleaned = stripHtmlTags(value).trim();
  return cleaned.length > 0 ? cleaned : undefined;
}

/** Safely extract a finite number. Returns undefined for NaN/Infinity/non-number. */
function cleanNumber(value: unknown): number | undefined {
  if (typeof value !== 'number' || !Number.isFinite(value)) return undefined;
  return value;
}

const VALID_NUTRI_SCORES = new Set<string>(['a', 'b', 'c', 'd', 'e']);
const VALID_NOVA_GROUPS = new Set<number>([1, 2, 3, 4]);

/** Validate and return a NutriScore grade or undefined */
function cleanNutriScore(value: unknown): NutriScoreGrade | undefined {
  if (typeof value !== 'string') return undefined;
  const lower = value.toLowerCase();
  return VALID_NUTRI_SCORES.has(lower) ? (lower as NutriScoreGrade) : undefined;
}

/** Validate and return a NOVA group or undefined */
function cleanNovaGroup(value: unknown): NovaGroup | undefined {
  if (typeof value !== 'number') return undefined;
  return VALID_NOVA_GROUPS.has(value) ? (value as NovaGroup) : undefined;
}

/** Validate and return an Eco-Score grade or undefined */
function cleanEcoScore(value: unknown): EcoScoreGrade | undefined {
  if (typeof value !== 'string') return undefined;
  const lower = value.toLowerCase();
  // 'unknown' is returned by the API when no eco-score is available
  if (lower === 'unknown' || lower === 'not-applicable') return undefined;
  return VALID_NUTRI_SCORES.has(lower) ? (lower as EcoScoreGrade) : undefined;
}

/**
 * Parse allergen tags from the API into clean human-readable strings.
 *
 * API returns tags like "en:milk", "en:nuts", "en:soybeans".
 * We strip the language prefix and capitalize.
 */
function parseAllergenTags(tags: unknown): readonly string[] {
  if (!Array.isArray(tags)) return [];

  const allergens: string[] = [];
  for (const tag of tags) {
    if (typeof tag !== 'string') continue;

    // Remove language prefix (e.g. "en:milk" → "milk")
    const parts = tag.split(':');
    const name = (parts[1] ?? parts[0] ?? '').trim();
    if (name.length === 0) continue;

    // Replace hyphens with spaces and capitalize each word
    const formatted = name
      .replace(/-/g, ' ')
      .replace(/\b\w/g, (c) => c.toUpperCase());

    allergens.push(formatted);
  }

  return allergens;
}

/** Extract nutrition info from raw nutriments object */
function mapNutrition(raw: unknown): NutritionInfo | undefined {
  if (raw === null || raw === undefined || typeof raw !== 'object') return undefined;

  const n = raw as Record<string, unknown>;

  const info: NutritionInfo = {
    energyKcal: cleanNumber(n['energy-kcal_100g']),
    energyKj: cleanNumber(n['energy-kj_100g']),
    fat: cleanNumber(n['fat_100g']),
    saturatedFat: cleanNumber(n['saturated-fat_100g']),
    transFat: cleanNumber(n['trans-fat_100g']),
    carbohydrates: cleanNumber(n['carbohydrates_100g']),
    sugars: cleanNumber(n['sugars_100g']),
    addedSugars: cleanNumber(n['added-sugars_100g']),
    fiber: cleanNumber(n['fiber_100g']),
    protein: cleanNumber(n['proteins_100g']),
    salt: cleanNumber(n['salt_100g']),
    sodium: cleanNumber(n['sodium_100g']),
  };

  // Only return if at least one value is present
  const hasAnyValue = Object.values(info).some((v) => v !== undefined);
  return hasAnyValue ? info : undefined;
}

/** Extract nutrient levels from the raw object */
function mapNutrientLevels(raw: unknown): NutrientLevels | undefined {
  if (raw === null || raw === undefined || typeof raw !== 'object') return undefined;

  const n = raw as Record<string, unknown>;

  const levels: NutrientLevels = {
    fat: cleanString(n['fat']),
    salt: cleanString(n['salt']),
    saturatedFat: cleanString(n['saturated-fat']),
    sugars: cleanString(n['sugars']),
  };

  const hasAnyValue = Object.values(levels).some((v) => v !== undefined);
  return hasAnyValue ? levels : undefined;
}

interface ServingInfo {
  readonly servingSizeText?: string;
  readonly servingAmount?: number;
  readonly packAmount?: number;
  readonly amountUnit?: AmountUnit;
}

/**
 * Serving and pack amounts. Numeric API fields win over parsed text. If the
 * serving and the pack are in different units (g vs ml) the pack is dropped
 * rather than guessed. Missing data stays undefined.
 */
function mapServing(raw: RawProduct): ServingInfo {
  const servingSizeText = cleanString(raw.serving_size);
  const apiUnit = cleanString(raw.product_quantity_unit)?.toLowerCase();

  const servingParsed = parseAmount(servingSizeText);
  const servingNumeric = toPositiveNumber(raw.serving_quantity);
  const packNumeric = toPositiveNumber(raw.product_quantity);
  const packParsed = parseAmount(cleanString(raw.quantity));

  // The unit of the numeric fields is only trusted when we can tell it.
  const unit: AmountUnit | undefined =
    servingParsed?.unit ??
    packParsed?.unit ??
    (apiUnit === 'ml' ? 'ml' : apiUnit === 'g' ? 'g' : undefined);

  const servingAmount = servingNumeric ?? servingParsed?.value;
  let packAmount = packNumeric ?? packParsed?.value;
  if (packParsed && packNumeric === undefined && servingParsed && packParsed.unit !== servingParsed.unit) {
    packAmount = undefined;
  }

  if (!unit || (servingAmount === undefined && packAmount === undefined)) {
    return { servingSizeText };
  }
  return { servingSizeText, servingAmount, packAmount, amountUnit: unit };
}

/**
 * Maps a raw Open Food Facts product object into our clean Product model.
 *
 * @param raw - The raw product object from the API
 * @param barcode - The barcode used for the lookup (fallback if not in response)
 * @returns A clean Product instance
 */
export function mapRawToProduct(raw: RawProduct, barcode: string): Product {
  return {
    barcode: cleanString(raw.code) ?? barcode,
    name: cleanString(raw.product_name),
    brand: cleanString(raw.brands),
    quantity: cleanString(raw.quantity),
    ...mapServing(raw),
    imageUrl: cleanString(raw.image_front_url) ?? cleanString(raw.image_url),
    ingredientsText: cleanString(raw.ingredients_text),
    allergens: parseAllergenTags(raw.allergens_tags),
    nutrition: mapNutrition(raw.nutriments),
    nutrientLevels: mapNutrientLevels(raw.nutrient_levels),
    nutriScoreGrade: cleanNutriScore(raw.nutriscore_grade) ?? cleanNutriScore(raw.nutrition_grades),
    novaGroup: cleanNovaGroup(raw.nova_group),
    ecoScoreGrade: cleanEcoScore(raw.ecoscore_grade),
  };
}

/**
 * NutriScan — Open Food Facts API Types
 *
 * Type definitions for the Open Food Facts API integration.
 * Includes raw API response shapes and our clean app-facing models.
 *
 * All barcode values are strings to preserve leading zeros.
 */

// ── Raw API Response Types ──────────────────────────────────────

/**
 * Subset of nutriments returned by the Open Food Facts API.
 * All values are per 100g. Fields may be absent.
 */
export interface RawNutriments {
  readonly 'energy-kcal_100g'?: number;
  readonly 'energy-kj_100g'?: number;
  readonly fat_100g?: number;
  readonly 'saturated-fat_100g'?: number;
  readonly 'trans-fat_100g'?: number;
  readonly carbohydrates_100g?: number;
  readonly sugars_100g?: number;
  readonly 'added-sugars_100g'?: number;
  readonly fiber_100g?: number;
  readonly proteins_100g?: number;
  readonly salt_100g?: number;
  readonly sodium_100g?: number;
}

/**
 * Subset of the raw product object returned by the Open Food Facts API.
 * Only the fields we actually use are typed here.
 */
export interface RawProduct {
  readonly code?: string;
  readonly product_name?: string;
  readonly brands?: string;
  readonly quantity?: string;
  readonly serving_size?: string;
  readonly serving_quantity?: number | string;
  readonly product_quantity?: number | string;
  readonly product_quantity_unit?: string;
  readonly image_url?: string;
  readonly image_front_url?: string;
  readonly ingredients_text?: string;
  readonly allergens?: string;
  readonly allergens_tags?: readonly string[];
  readonly nutriments?: RawNutriments;
  readonly nutriscore_grade?: string;
  readonly nutriscore_score?: number;
  readonly nova_group?: number;
  readonly ecoscore_grade?: string;
  readonly nutrition_grades?: string;
  readonly nutrient_levels?: Readonly<Record<string, string>>;
}

/**
 * Shape of the full API response from
 * https://world.openfoodfacts.org/api/v2/product/{barcode}.json
 */
export interface RawAPIResponse {
  readonly code?: string;
  readonly status?: number;
  readonly status_verbose?: string;
  readonly product?: RawProduct;
}

// ── App-Facing Models ───────────────────────────────────────────

import type { ProductSourceMetadata } from '../ocr/types';

/**
 * Clean nutrition information for display.
 * All values are per 100g. Only populated when data exists.
 */
export interface NutritionInfo {
  readonly energyKcal?: number;
  readonly energyKj?: number;
  readonly fat?: number;
  readonly saturatedFat?: number;
  readonly transFat?: number;
  readonly carbohydrates?: number;
  readonly sugars?: number;
  readonly addedSugars?: number;
  readonly fiber?: number;
  readonly protein?: number;
  readonly salt?: number;
  readonly sodium?: number;
}

/**
 * Nutrient level indicators returned by the API.
 * Values are typically 'low', 'moderate', or 'high'.
 */
export interface NutrientLevels {
  readonly fat?: string;
  readonly salt?: string;
  readonly saturatedFat?: string;
  readonly sugars?: string;
}

/** Nutri-Score grade: a (best) through e (worst) */
export type NutriScoreGrade = 'a' | 'b' | 'c' | 'd' | 'e';

/** NOVA food processing classification: 1 (unprocessed) to 4 (ultra-processed) */
export type NovaGroup = 1 | 2 | 3 | 4;

/** Eco-Score grade: a (best) through e (worst) */
export type EcoScoreGrade = 'a' | 'b' | 'c' | 'd' | 'e';

/**
 * Our clean, app-facing product model.
 * Only `barcode` is guaranteed; all other fields are optional
 * because the API may return incomplete data.
 */
export interface Product {
  /** The product barcode (always a string, preserving leading zeros) */
  readonly barcode: string;
  /** Product display name */
  readonly name?: string;
  /** Brand name(s) */
  readonly brand?: string;
  /** Package quantity (e.g. "400 g") */
  readonly quantity?: string;
  /** Serving size as printed on the label (e.g. "1 finger (20.7 g)") */
  readonly servingSizeText?: string;
  /** Serving size in grams or millilitres (see `amountUnit`) */
  readonly servingAmount?: number;
  /** Whole-pack net amount in grams or millilitres (see `amountUnit`) */
  readonly packAmount?: number;
  /** Unit shared by `servingAmount` and `packAmount` */
  readonly amountUnit?: 'g' | 'ml';
  /** URL to the product image */
  readonly imageUrl?: string;
  /** Raw ingredients text */
  readonly ingredientsText?: string;
  /** List of allergens (cleaned, human-readable) */
  readonly allergens: readonly string[];
  /** Nutrition facts per 100g */
  readonly nutrition?: NutritionInfo;
  /** Nutrient level indicators */
  readonly nutrientLevels?: NutrientLevels;
  /** Nutri-Score grade (a–e), only when returned by API */
  readonly nutriScoreGrade?: NutriScoreGrade;
  /** NOVA food processing group (1–4), only when returned by API */
  readonly novaGroup?: NovaGroup;
  /** Eco-Score grade (a–e), only when returned by API */
  readonly ecoScoreGrade?: EcoScoreGrade;
  /** Packaging scan, OCR, or manual entry origin metadata */
  readonly sourceMetadata?: ProductSourceMetadata;
}

// ── Lookup Result Types ─────────────────────────────────────────

/** Kinds of errors that can occur during product lookup */
export type ProductLookupErrorKind =
  | 'network'
  | 'timeout'
  | 'server'
  | 'invalid_response'
  | 'invalid_barcode';

/** Discriminated union result for product lookups */
export type ProductLookupResult =
  | { readonly status: 'found'; readonly product: Product }
  | { readonly status: 'not_found'; readonly barcode: string }
  | { readonly status: 'error'; readonly errorKind: ProductLookupErrorKind; readonly message: string };

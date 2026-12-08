/**
 * NutriScan — Packaging Scan & OCR Types
 *
 * Types for on-device packaging OCR scanning, ingredient parsing,
 * nutritional facts extraction, and confidence tracking.
 */
import type { NutritionInfo } from '../openFoodFacts/types';

export type OCRConfidenceLevel = 'high' | 'medium' | 'low';

export interface WordConfidenceToken {
  readonly word: string;
  readonly confidence: number; // 0 - 100
  readonly isUncertain: boolean;
  readonly reason?: string;
}

export interface SubIngredientGroup {
  readonly parent: string;
  readonly subIngredients: readonly string[];
}

export interface DetectedAdditive {
  readonly code?: string; // e.g. "E621"
  readonly name: string;
  readonly functionalClass?: string; // e.g. "preservative", "colour", "sweetener", "emulsifier"
  readonly isRestricted?: boolean;
}

export interface ParsedIngredientScan {
  readonly rawText: string;
  readonly ingredients: readonly string[];
  readonly subIngredients: readonly SubIngredientGroup[];
  readonly additives: readonly DetectedAdditive[];
  readonly allergens: readonly string[];
  readonly precautionaryStatements: readonly string[];
  readonly ingredientPercentages?: Readonly<Record<string, number>>;
  readonly compoundIngredients?: readonly string[];
  readonly functionalGroups?: {
    readonly preservatives: readonly string[];
    readonly colours: readonly string[];
    readonly sweeteners: readonly string[];
    readonly emulsifiers: readonly string[];
  };
  readonly wordConfidences: readonly WordConfidenceToken[];
  readonly overallConfidence: number; // 0 - 100
  readonly confidenceLevel: OCRConfidenceLevel;
}

export type NutritionBasis = 'per_100g' | 'per_100ml' | 'per_serving';

export interface ParsedNutritionScan {
  readonly rawText: string;
  readonly values: NutritionInfo;
  readonly basis: NutritionBasis;
  readonly servingSize?: string;
  readonly servingWeightGrams?: number;
  readonly isNormalized: boolean;
  readonly isComparable: boolean;
  readonly missingFields: readonly string[];
  readonly fieldConfidences: Readonly<Record<string, number>>;
  readonly overallConfidence: number; // 0 - 100
  readonly confidenceLevel: OCRConfidenceLevel;
}

export type ProductDataSourceKind =
  | 'api'
  | 'ocr_ingredients'
  | 'ocr_nutrition'
  | 'ocr_combined'
  | 'manual'
  | 'hybrid';

export interface ProductSourceMetadata {
  readonly dataSource: ProductDataSourceKind;
  readonly ingredientsSource?: 'api' | 'ocr' | 'manual';
  readonly nutritionSource?: 'api' | 'ocr' | 'manual';
  readonly ingredientsConfidence?: number;
  readonly nutritionConfidence?: number;
  readonly capturedImages?: readonly string[];
  readonly servingSize?: string;
  readonly isServingNormalized?: boolean;
  readonly rawScannedIngredients?: string;
  readonly rawScannedNutrition?: string;
  readonly capturedAt: string;
}

export interface CapturedPackagingPhoto {
  readonly id: string;
  readonly uri: string;
  readonly rotationDegrees: number; // 0, 90, 180, 270
  readonly sectionName?: string;
}


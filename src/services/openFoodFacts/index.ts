/**
 * NutriScan — Open Food Facts Service
 *
 * Public API surface for product lookups.
 */
export { lookupProduct } from './api';
export { clearCache } from './cache';
export type {
  Product,
  NutritionInfo,
  NutrientLevels,
  NutriScoreGrade,
  NovaGroup,
  EcoScoreGrade,
  ProductLookupResult,
  ProductLookupErrorKind,
} from './types';

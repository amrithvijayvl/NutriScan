/**
 * NutriScan — Route Parameter Types
 */
import type { BarcodeFormat } from '../features/barcode/types/barcode';

/**
 * Parameters for the barcode result screen.
 * Both fields are strings when received via route params
 * and must be validated before use.
 */
export interface BarcodeResultParams {
  value: string;
  format: string; // Validated to BarcodeFormat at runtime
}

/**
 * Parameters for the product detail screen.
 * The barcode is always a string to preserve leading zeros.
 */
export interface ProductScreenParams {
  barcode: string;
}

/**
 * Validates that a raw format string is a supported BarcodeFormat.
 */
export function isValidBarcodeFormat(format: string): format is BarcodeFormat {
  return ['ean13', 'ean8', 'upca', 'upce'].includes(format);
}


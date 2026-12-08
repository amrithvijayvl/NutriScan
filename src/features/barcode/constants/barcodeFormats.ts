/**
 * NutriScan — Barcode Format Constants
 *
 * Maps between expo-camera barcode types and our internal format
 * identifiers. Only retail food barcode formats are enabled to
 * minimize false positives from non-product barcodes.
 */
import type { BarcodeFormat, ExpoBarcodeScannerType } from '../types/barcode';

/**
 * Barcode types to request from expo-camera's CameraView.
 * Only retail product formats — no QR, Aztec, DataMatrix, etc.
 */
export const SUPPORTED_EXPO_BARCODE_TYPES: readonly ExpoBarcodeScannerType[] = [
  'ean13',
  'ean8',
  'upc_a',
  'upc_e',
] as const;

/**
 * Maps expo-camera's barcode type strings to our internal format.
 */
export const EXPO_TO_INTERNAL_FORMAT: Readonly<Record<ExpoBarcodeScannerType, BarcodeFormat>> = {
  ean13: 'ean13',
  ean8: 'ean8',
  upc_a: 'upca',
  upc_e: 'upce',
};

/**
 * Expected digit lengths for each barcode format.
 * Used for cross-validation between detected type and actual value.
 */
export const FORMAT_EXPECTED_LENGTHS: Readonly<Record<BarcodeFormat, readonly number[]>> = {
  ean13: [13],
  ean8: [8],
  upca: [12],
  // UPC-E can be encoded as 6, 7, or 8 digits depending on representation
  upce: [6, 7, 8],
};

/**
 * Maximum barcode length we will accept for any format.
 * Acts as a safety bound against malformed scanner output.
 */
export const MAX_BARCODE_LENGTH = 13;

/**
 * Minimum barcode length we will accept for any format.
 */
export const MIN_BARCODE_LENGTH = 6;

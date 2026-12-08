/**
 * NutriScan — Barcode Types
 *
 * Central type definitions for barcode scanning, validation,
 * and result handling. All barcode values are ALWAYS strings
 * to preserve leading zeros and prevent data loss.
 */

/**
 * Internal barcode format identifiers for retail food products.
 * These are the formats NutriScan actively supports and validates.
 */
export type BarcodeFormat = 'ean13' | 'ean8' | 'upca' | 'upce';

/**
 * The raw barcode type strings returned by expo-camera's
 * BarcodeScanningResult.type field.
 */
export type ExpoBarcodeScannerType = 'ean13' | 'ean8' | 'upc_a' | 'upc_e';

/**
 * Discriminated union result type for barcode validation.
 * Consumers can narrow the type by checking the `valid` field.
 */
export type BarcodeValidationResult =
  | { readonly valid: true; readonly value: string; readonly format: BarcodeFormat }
  | { readonly valid: false; readonly reason: string };

/**
 * Represents a successfully scanned and validated barcode.
 * Immutable once created.
 */
export interface ScannedBarcode {
  /** The validated barcode string (always a string, preserving leading zeros) */
  readonly value: string;
  /** The detected and validated barcode format */
  readonly format: BarcodeFormat;
  /** Timestamp when the barcode was captured (Date.now()) */
  readonly scannedAt: number;
}

/**
 * Display-friendly label for each barcode format.
 */
export const BARCODE_FORMAT_LABELS: Readonly<Record<BarcodeFormat, string>> = {
  ean13: 'EAN-13',
  ean8: 'EAN-8',
  upca: 'UPC-A',
  upce: 'UPC-E',
};

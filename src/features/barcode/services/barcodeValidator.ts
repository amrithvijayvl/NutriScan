/**
 * NutriScan — Barcode Validator Service
 *
 * Central validation pipeline for barcode data from both camera
 * scanning and manual entry. Treats ALL input as untrusted.
 *
 * Pipeline:
 *   1. Normalize (trim whitespace)
 *   2. Reject empty / non-numeric
 *   3. Length bounds check
 *   4. Map scanner type to internal format (or infer from length)
 *   5. Cross-validate format vs. length
 *   6. Checksum validation (where applicable)
 *   7. Return typed result
 */
import type {
  BarcodeFormat,
  BarcodeValidationResult,
  ExpoBarcodeScannerType,
} from '../types/barcode';
import {
  EXPO_TO_INTERNAL_FORMAT,
  FORMAT_EXPECTED_LENGTHS,
  MAX_BARCODE_LENGTH,
  MIN_BARCODE_LENGTH,
} from '../constants/barcodeFormats';
import {
  validateEAN13Checksum,
  validateEAN8Checksum,
  validateUPCAChecksum,
} from '../utils/checksum';

/** Regex: only ASCII digits */
const NUMERIC_ONLY = /^\d+$/;

/**
 * Validates a barcode from the camera scanner.
 *
 * @param rawData - The `data` field from BarcodeScanningResult
 * @param rawType - The `type` field from BarcodeScanningResult
 * @returns Discriminated union: valid result or rejection reason
 */
export function validateScannedBarcode(
  rawData: string,
  rawType: string,
): BarcodeValidationResult {
  // Step 1: Normalize
  const value = rawData.trim();

  // Step 2: Basic validation
  if (value.length === 0) {
    return { valid: false, reason: 'Empty barcode value' };
  }

  if (!NUMERIC_ONLY.test(value)) {
    return { valid: false, reason: 'Barcode contains non-numeric characters' };
  }

  // Step 3: Length bounds
  if (value.length < MIN_BARCODE_LENGTH || value.length > MAX_BARCODE_LENGTH) {
    return { valid: false, reason: `Barcode length ${value.length} is outside valid range` };
  }

  // Step 4: Map scanner type
  const expoType = rawType as ExpoBarcodeScannerType;
  const format = EXPO_TO_INTERNAL_FORMAT[expoType];

  if (!format) {
    return { valid: false, reason: 'Unsupported barcode format' };
  }

  // Step 5: Cross-validate format vs length
  const expectedLengths = FORMAT_EXPECTED_LENGTHS[format];
  if (!expectedLengths.includes(value.length)) {
    return {
      valid: false,
      reason: `Barcode length ${value.length} does not match expected format ${format}`,
    };
  }

  // Step 6: Checksum validation
  const checksumResult = validateChecksum(value, format);
  if (checksumResult !== null) {
    return checksumResult;
  }

  // Step 7: Valid
  return { valid: true, value, format };
}

/**
 * Validates a manually entered barcode.
 *
 * Since there is no scanner-reported type, the format is inferred
 * from the digit count.
 *
 * @param rawInput - User-typed barcode string
 * @returns Discriminated union: valid result or rejection reason
 */
export function validateManualBarcode(rawInput: string): BarcodeValidationResult {
  // Step 1: Normalize
  const value = rawInput.trim();

  // Step 2: Basic validation
  if (value.length === 0) {
    return { valid: false, reason: 'Please enter a barcode number' };
  }

  if (!NUMERIC_ONLY.test(value)) {
    return { valid: false, reason: 'Barcode must contain only numbers' };
  }

  // Step 3: Length bounds
  if (value.length < MIN_BARCODE_LENGTH || value.length > MAX_BARCODE_LENGTH) {
    return {
      valid: false,
      reason: `Enter a valid barcode (${MIN_BARCODE_LENGTH}–${MAX_BARCODE_LENGTH} digits)`,
    };
  }

  // Step 4: Infer format from length
  const format = inferFormatFromLength(value.length);
  if (!format) {
    return {
      valid: false,
      reason: `Barcode length ${value.length} does not match a supported format`,
    };
  }

  // Step 5: Checksum
  const checksumResult = validateChecksum(value, format);
  if (checksumResult !== null) {
    return checksumResult;
  }

  return { valid: true, value, format };
}

/**
 * Infers the most likely barcode format from digit count.
 * Returns null if the length doesn't match any supported format.
 */
function inferFormatFromLength(length: number): BarcodeFormat | null {
  switch (length) {
    case 13:
      return 'ean13';
    case 12:
      return 'upca';
    case 8:
      // Could be EAN-8 or UPC-E (8-digit representation).
      // Default to EAN-8 since it's more common for food products.
      return 'ean8';
    case 7:
    case 6:
      return 'upce';
    default:
      return null;
  }
}

/**
 * Runs checksum validation for formats that support it.
 * Returns a failure result if checksum is invalid, or null if valid/skipped.
 */
function validateChecksum(
  value: string,
  format: BarcodeFormat,
): BarcodeValidationResult | null {
  switch (format) {
    case 'ean13':
      if (!validateEAN13Checksum(value)) {
        return { valid: false, reason: 'Invalid EAN-13 check digit' };
      }
      return null;

    case 'ean8':
      if (!validateEAN8Checksum(value)) {
        return { valid: false, reason: 'Invalid EAN-8 check digit' };
      }
      return null;

    case 'upca':
      if (!validateUPCAChecksum(value)) {
        return { valid: false, reason: 'Invalid UPC-A check digit' };
      }
      return null;

    case 'upce':
      // UPC-E checksum validation is complex (requires expansion to UPC-A).
      // Documented limitation: we accept the scanner's detection for UPC-E
      // without independent checksum verification.
      return null;

    default:
      return null;
  }
}

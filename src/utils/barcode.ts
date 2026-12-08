import { validateManualBarcode } from '../features/barcode/services/barcodeValidator';

/**
 * Validates whether a barcode string is non-empty and passes barcode format validation.
 */
export function isValidBarcodeString(value: string): boolean {
  if (!value || typeof value !== 'string') return false;
  const result = validateManualBarcode(value.trim());
  return result.valid;
}

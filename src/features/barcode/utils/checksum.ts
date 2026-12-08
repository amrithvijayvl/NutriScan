/**
 * NutriScan — EAN/UPC Checksum Validation
 *
 * Implements the standard GS1 Mod-10 check digit algorithm
 * used by EAN-13, EAN-8, and UPC-A barcodes.
 *
 * Reference: https://www.gs1.org/services/check-digit-calculator
 *
 * The algorithm:
 *   1. Starting from the rightmost digit (excluding check digit),
 *      alternate multiplying by 3 and 1.
 *   2. Sum all products.
 *   3. Check digit = (10 - (sum % 10)) % 10
 */

/**
 * Validates the check digit of an EAN-13 barcode.
 * @param value - 13-digit numeric string
 * @returns true if the check digit is valid
 */
export function validateEAN13Checksum(value: string): boolean {
  if (value.length !== 13) return false;
  return validateGS1Checksum(value);
}

/**
 * Validates the check digit of an EAN-8 barcode.
 * @param value - 8-digit numeric string
 * @returns true if the check digit is valid
 */
export function validateEAN8Checksum(value: string): boolean {
  if (value.length !== 8) return false;
  return validateGS1Checksum(value);
}

/**
 * Validates the check digit of a UPC-A barcode.
 * @param value - 12-digit numeric string
 * @returns true if the check digit is valid
 */
export function validateUPCAChecksum(value: string): boolean {
  if (value.length !== 12) return false;
  return validateGS1Checksum(value);
}

/**
 * General GS1 Mod-10 check digit validation.
 *
 * Works for any GS1 standard length (EAN-13, EAN-8, UPC-A, etc.)
 * The last digit is the check digit. Digits at odd positions
 * (from right, 1-indexed) are multiplied by 1, even positions by 3.
 *
 * @param value - Numeric string with check digit as last character
 * @returns true if the check digit is valid
 */
function validateGS1Checksum(value: string): boolean {
  let sum = 0;
  const length = value.length;

  for (let i = 0; i < length - 1; i++) {
    const digit = Number(value[i]);
    // Positions are counted from the right (1-indexed).
    // The check digit (last) is position 1.
    // So for the digits excluding the check digit:
    //   last-1 is position 2 (weight 3)
    //   last-2 is position 3 (weight 1)
    //   etc.
    // Starting from left (index 0), the weight alternates based on
    // whether (length - 1 - i) is even or odd.
    const weight = (length - 1 - i) % 2 === 0 ? 1 : 3;
    sum += digit * weight;
  }

  const calculatedCheck = (10 - (sum % 10)) % 10;
  const actualCheck = Number(value[length - 1]);

  return calculatedCheck === actualCheck;
}

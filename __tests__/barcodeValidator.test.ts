/**
 * NutriScan — Barcode Validator Tests
 *
 * Tests the complete validation pipeline for both camera-scanned
 * and manually-entered barcodes.
 */
import {
  validateScannedBarcode,
  validateManualBarcode,
} from '../src/features/barcode/services/barcodeValidator';

describe('validateScannedBarcode', () => {
  // ── Valid Barcodes ──────────────────────────────────────────────

  it('accepts a valid EAN-13 barcode', () => {
    const result = validateScannedBarcode('5901234123457', 'ean13');
    expect(result).toEqual({
      valid: true,
      value: '5901234123457',
      format: 'ean13',
    });
  });

  it('accepts a valid EAN-8 barcode', () => {
    const result = validateScannedBarcode('96385074', 'ean8');
    expect(result).toEqual({
      valid: true,
      value: '96385074',
      format: 'ean8',
    });
  });

  it('accepts a valid UPC-A barcode', () => {
    const result = validateScannedBarcode('036000291452', 'upc_a');
    expect(result).toEqual({
      valid: true,
      value: '036000291452',
      format: 'upca',
    });
  });

  it('accepts a valid UPC-E barcode', () => {
    // UPC-E: 8-digit representation
    const result = validateScannedBarcode('04252614', 'upc_e');
    expect(result).toEqual({
      valid: true,
      value: '04252614',
      format: 'upce',
    });
  });

  // ── Leading Zeros ──────────────────────────────────────────────

  it('preserves leading zeros in EAN-13', () => {
    const result = validateScannedBarcode('0012345678905', 'ean13');
    expect(result.valid).toBe(true);
    if (result.valid) {
      expect(result.value).toBe('0012345678905');
      expect(result.value.startsWith('0')).toBe(true);
    }
  });

  it('preserves leading zeros in UPC-A', () => {
    const result = validateScannedBarcode('036000291452', 'upc_a');
    expect(result.valid).toBe(true);
    if (result.valid) {
      expect(result.value).toBe('036000291452');
    }
  });

  // ── Whitespace Handling ────────────────────────────────────────

  it('trims whitespace around barcode value', () => {
    const result = validateScannedBarcode('  5901234123457  ', 'ean13');
    expect(result.valid).toBe(true);
    if (result.valid) {
      expect(result.value).toBe('5901234123457');
    }
  });

  // ── Invalid Inputs ─────────────────────────────────────────────

  it('rejects empty barcode value', () => {
    const result = validateScannedBarcode('', 'ean13');
    expect(result.valid).toBe(false);
  });

  it('rejects whitespace-only barcode', () => {
    const result = validateScannedBarcode('   ', 'ean13');
    expect(result.valid).toBe(false);
  });

  it('rejects alphabetic input', () => {
    const result = validateScannedBarcode('abcdefghijklm', 'ean13');
    expect(result.valid).toBe(false);
    if (!result.valid) {
      expect(result.reason).toContain('non-numeric');
    }
  });

  it('rejects mixed alphanumeric input', () => {
    const result = validateScannedBarcode('590ABC123457', 'ean13');
    expect(result.valid).toBe(false);
  });

  it('rejects unsupported barcode type', () => {
    const result = validateScannedBarcode('1234567890', 'qr');
    expect(result.valid).toBe(false);
    if (!result.valid) {
      expect(result.reason).toContain('Unsupported');
    }
  });

  it('rejects barcode with wrong length for format', () => {
    // 12-digit value with ean13 type (expects 13)
    const result = validateScannedBarcode('590123412345', 'ean13');
    expect(result.valid).toBe(false);
    if (!result.valid) {
      expect(result.reason).toContain('length');
    }
  });

  it('rejects barcode with invalid checksum', () => {
    // Valid format but wrong check digit (last digit should be 7)
    const result = validateScannedBarcode('5901234123450', 'ean13');
    expect(result.valid).toBe(false);
    if (!result.valid) {
      expect(result.reason).toContain('check digit');
    }
  });

  it('rejects barcode shorter than minimum length', () => {
    const result = validateScannedBarcode('12345', 'upc_e');
    expect(result.valid).toBe(false);
  });
});

describe('validateManualBarcode', () => {
  it('accepts and infers EAN-13 from 13 digits', () => {
    const result = validateManualBarcode('5901234123457');
    expect(result).toEqual({
      valid: true,
      value: '5901234123457',
      format: 'ean13',
    });
  });

  it('accepts and infers UPC-A from 12 digits', () => {
    const result = validateManualBarcode('036000291452');
    expect(result).toEqual({
      valid: true,
      value: '036000291452',
      format: 'upca',
    });
  });

  it('accepts and infers EAN-8 from 8 digits', () => {
    const result = validateManualBarcode('96385074');
    expect(result).toEqual({
      valid: true,
      value: '96385074',
      format: 'ean8',
    });
  });

  it('rejects empty input with user-friendly message', () => {
    const result = validateManualBarcode('');
    expect(result.valid).toBe(false);
    if (!result.valid) {
      expect(result.reason).toContain('enter');
    }
  });

  it('rejects non-numeric input with user-friendly message', () => {
    const result = validateManualBarcode('hello world');
    expect(result.valid).toBe(false);
    if (!result.valid) {
      expect(result.reason).toContain('numbers');
    }
  });

  it('rejects unsupported length (e.g., 10 digits)', () => {
    const result = validateManualBarcode('1234567890');
    expect(result.valid).toBe(false);
  });

  it('preserves leading zeros from manual input', () => {
    const result = validateManualBarcode('0012345678905');
    expect(result.valid).toBe(true);
    if (result.valid) {
      expect(result.value).toBe('0012345678905');
    }
  });

  it('trims whitespace from manual input', () => {
    const result = validateManualBarcode('  5901234123457  ');
    expect(result.valid).toBe(true);
    if (result.valid) {
      expect(result.value).toBe('5901234123457');
    }
  });
});

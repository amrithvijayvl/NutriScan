/**
 * NutriScan — Checksum Tests
 *
 * Tests the GS1 Mod-10 check digit validation for EAN/UPC barcodes.
 */
import {
  validateEAN13Checksum,
  validateEAN8Checksum,
  validateUPCAChecksum,
} from '../src/features/barcode/utils/checksum';

describe('validateEAN13Checksum', () => {
  it('validates a known-good EAN-13', () => {
    expect(validateEAN13Checksum('5901234123457')).toBe(true);
  });

  it('validates another known-good EAN-13', () => {
    expect(validateEAN13Checksum('4006381333931')).toBe(true);
  });

  it('validates EAN-13 with leading zero', () => {
    expect(validateEAN13Checksum('0012345678905')).toBe(true);
  });

  it('rejects EAN-13 with wrong check digit', () => {
    expect(validateEAN13Checksum('5901234123450')).toBe(false);
  });

  it('rejects EAN-13 with wrong check digit (off by one)', () => {
    expect(validateEAN13Checksum('5901234123458')).toBe(false);
  });

  it('rejects wrong length', () => {
    expect(validateEAN13Checksum('590123412345')).toBe(false); // 12 digits
  });

  it('validates ISBN-13 (which uses EAN-13 format)', () => {
    expect(validateEAN13Checksum('9780306406157')).toBe(true);
  });
});

describe('validateEAN8Checksum', () => {
  it('validates a known-good EAN-8', () => {
    expect(validateEAN8Checksum('96385074')).toBe(true);
  });

  it('validates another known-good EAN-8', () => {
    expect(validateEAN8Checksum('55123457')).toBe(true);
  });

  it('rejects EAN-8 with wrong check digit', () => {
    expect(validateEAN8Checksum('96385070')).toBe(false);
  });

  it('rejects wrong length', () => {
    expect(validateEAN8Checksum('9638507')).toBe(false); // 7 digits
  });
});

describe('validateUPCAChecksum', () => {
  it('validates a known-good UPC-A', () => {
    expect(validateUPCAChecksum('036000291452')).toBe(true);
  });

  it('validates another known-good UPC-A', () => {
    expect(validateUPCAChecksum('012345678905')).toBe(true);
  });

  it('validates UPC-A with leading zero', () => {
    expect(validateUPCAChecksum('042100005264')).toBe(true);
  });

  it('rejects UPC-A with wrong check digit', () => {
    expect(validateUPCAChecksum('036000291450')).toBe(false);
  });

  it('rejects wrong length', () => {
    expect(validateUPCAChecksum('03600029145')).toBe(false); // 11 digits
  });
});

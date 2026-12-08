/**
 * NutriScan — Open Food Facts API Client Tests
 */
import { lookupProduct } from '../../../src/services/openFoodFacts/api';
import { clearCache } from '../../../src/services/openFoodFacts/cache';

// Mock fetch globally
const mockFetch = jest.fn();
(globalThis as Record<string, unknown>).fetch = mockFetch;

// Suppress logger output during tests
jest.mock('../../../src/lib/logger', () => ({
  logger: {
    debug: jest.fn(),
    info: jest.fn(),
    warn: jest.fn(),
    error: jest.fn(),
  },
}));

describe('lookupProduct', () => {
  beforeEach(() => {
    mockFetch.mockReset();
    clearCache();
  });

  const VALID_BARCODE = '3017620422003';

  const successResponse = {
    code: '3017620422003',
    status: 1,
    status_verbose: 'product found',
    product: {
      code: '3017620422003',
      product_name: 'Nutella',
      brands: 'Ferrero',
      nutriments: {
        'energy-kcal_100g': 539,
        fat_100g: 30.9,
      },
      allergens_tags: ['en:milk'],
      nutriscore_grade: 'e',
      nova_group: 4,
    },
  };

  it('returns found product for a valid barcode', async () => {
    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: async () => successResponse,
    });

    const result = await lookupProduct(VALID_BARCODE);

    expect(result.status).toBe('found');
    if (result.status === 'found') {
      expect(result.product.barcode).toBe('3017620422003');
      expect(result.product.name).toBe('Nutella');
      expect(result.product.brand).toBe('Ferrero');
    }
  });

  it('returns not_found when API reports status 0', async () => {
    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        code: '0000000000000',
        status: 0,
        status_verbose: 'product not found',
      }),
    });

    const result = await lookupProduct('0000000000000');
    expect(result.status).toBe('not_found');
  });

  it('returns not_found (not an error) when the API answers HTTP 404 with a JSON body', async () => {
    mockFetch.mockResolvedValueOnce({
      ok: false,
      status: 404,
      json: async () => ({ code: '0000000000000', status: 0, status_verbose: 'product not found' }),
    });

    const result = await lookupProduct('0000000000000');
    expect(result.status).toBe('not_found');
  });

  it('returns not_found when HTTP 404 has an unreadable body', async () => {
    mockFetch.mockResolvedValueOnce({
      ok: false,
      status: 404,
      json: async () => {
        throw new Error('not json');
      },
    });

    const result = await lookupProduct('0000000000000');
    expect(result.status).toBe('not_found');
  });

  it('still reports a genuine server failure (HTTP 503) as an error', async () => {
    mockFetch.mockResolvedValueOnce({ ok: false, status: 503 });

    const result = await lookupProduct('0000000000000');
    expect(result.status).toBe('error');
    if (result.status === 'error') {
      expect(result.errorKind).toBe('server');
    }
  });

  it('returns error for invalid barcode format', async () => {
    const result = await lookupProduct('abc');
    expect(result.status).toBe('error');
    if (result.status === 'error') {
      expect(result.errorKind).toBe('invalid_barcode');
    }
  });

  it('returns error for too-short barcode', async () => {
    const result = await lookupProduct('123');
    expect(result.status).toBe('error');
    if (result.status === 'error') {
      expect(result.errorKind).toBe('invalid_barcode');
    }
  });

  it('returns error for too-long barcode', async () => {
    const result = await lookupProduct('12345678901234');
    expect(result.status).toBe('error');
    if (result.status === 'error') {
      expect(result.errorKind).toBe('invalid_barcode');
    }
  });

  it('returns network error on fetch failure', async () => {
    mockFetch.mockRejectedValueOnce(new Error('Network request failed'));

    const result = await lookupProduct(VALID_BARCODE);
    expect(result.status).toBe('error');
    if (result.status === 'error') {
      expect(result.errorKind).toBe('network');
    }
  });

  it('returns timeout error on AbortError', async () => {
    const abortError = new Error('Aborted');
    abortError.name = 'AbortError';
    mockFetch.mockRejectedValueOnce(abortError);

    const result = await lookupProduct(VALID_BARCODE);
    expect(result.status).toBe('error');
    if (result.status === 'error') {
      expect(result.errorKind).toBe('timeout');
    }
  });

  it('returns server error on non-200 response', async () => {
    mockFetch.mockResolvedValueOnce({
      ok: false,
      status: 500,
    });

    const result = await lookupProduct(VALID_BARCODE);
    expect(result.status).toBe('error');
    if (result.status === 'error') {
      expect(result.errorKind).toBe('server');
    }
  });

  it('returns invalid_response on JSON parse failure', async () => {
    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: async () => {
        throw new Error('Invalid JSON');
      },
    });

    const result = await lookupProduct(VALID_BARCODE);
    expect(result.status).toBe('error');
    if (result.status === 'error') {
      expect(result.errorKind).toBe('invalid_response');
    }
  });

  it('returns cached result on second call', async () => {
    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: async () => successResponse,
    });

    // First call — hits API
    const result1 = await lookupProduct(VALID_BARCODE);
    expect(result1.status).toBe('found');
    expect(mockFetch).toHaveBeenCalledTimes(1);

    // Second call — should use cache
    const result2 = await lookupProduct(VALID_BARCODE);
    expect(result2.status).toBe('found');
    // fetch should NOT have been called again
    expect(mockFetch).toHaveBeenCalledTimes(1);
  });

  it('preserves leading zeros in barcode', async () => {
    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        ...successResponse,
        code: '0012345678905',
        product: { ...successResponse.product, code: '0012345678905' },
      }),
    });

    const result = await lookupProduct('0012345678905');

    // Check the URL was called with the leading-zero barcode
    expect(mockFetch).toHaveBeenCalledWith(
      expect.stringContaining('/0012345678905.json'),
      expect.any(Object),
    );

    if (result.status === 'found') {
      expect(result.product.barcode).toBe('0012345678905');
    }
  });

  it('handles response with missing product object', async () => {
    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        code: VALID_BARCODE,
        status: 1,
        // product field is missing
      }),
    });

    const result = await lookupProduct(VALID_BARCODE);
    expect(result.status).toBe('not_found');
  });

  it('includes correct User-Agent header', async () => {
    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: async () => successResponse,
    });

    await lookupProduct(VALID_BARCODE);

    expect(mockFetch).toHaveBeenCalledWith(
      expect.any(String),
      expect.objectContaining({
        headers: expect.objectContaining({
          'User-Agent': expect.stringContaining('NutriScan'),
        }),
      }),
    );
  });

  it('requests specific fields to reduce response size', async () => {
    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: async () => successResponse,
    });

    await lookupProduct(VALID_BARCODE);

    const calledUrl = mockFetch.mock.calls[0]?.[0] as string;
    expect(calledUrl).toContain('fields=');
    expect(calledUrl).toContain('product_name');
    expect(calledUrl).toContain('nutriments');
    expect(calledUrl).toContain('allergens_tags');
  });
});

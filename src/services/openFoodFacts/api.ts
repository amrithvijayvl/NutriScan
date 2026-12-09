/**
 * NutriScan — Open Food Facts API Client
 *
 * Single public function: lookupProduct(barcode)
 *
 * Architecture:
 *   1. Validate barcode input
 *   2. Check cache
 *   3. Fetch from API with timeout
 *   4. Parse & validate response
 *   5. Map to clean Product model
 *   6. Cache successful results
 *   7. Return typed result
 *
 * Security:
 *   • Uses HTTPS only
 *   • Validates barcode before making requests
 *   • Does not log sensitive data in production
 *   • Does not inject raw API HTML
 *   • Reasonable request timeout (10s)
 */
import type { RawAPIResponse, ProductLookupResult } from './types';
import { mapRawToProduct } from './mapper';
import { getCached, setCached } from './cache';
import { config } from '../../lib/config';
import { logger } from '../../lib/logger';

/** Regex: only ASCII digits, 6–13 characters */
const VALID_BARCODE_PATTERN = /^\d{6,13}$/;

/** Fields to request from the API (reduces response size significantly) */
const API_FIELDS = [
  'code',
  'product_name',
  'brands',
  'quantity',
  'serving_size',
  'serving_quantity',
  'product_quantity',
  'product_quantity_unit',
  'image_url',
  'image_front_url',
  'ingredients_text',
  'allergens',
  'allergens_tags',
  'nutriments',
  'nutriscore_grade',
  'nutriscore_score',
  'nova_group',
  'ecoscore_grade',
  'nutrition_grades',
  'nutrient_levels',
].join(',');

/**
 * Look up a product by barcode via the Open Food Facts API.
 *
 * @param barcode - The barcode string (must be numeric, 6–13 digits)
 * @returns A discriminated union result: found, not_found, or error
 */
export async function lookupProduct(barcode: string): Promise<ProductLookupResult> {
  // ── Step 1: Validate barcode ──────────────────────────────────
  if (!VALID_BARCODE_PATTERN.test(barcode)) {
    return {
      status: 'error',
      errorKind: 'invalid_barcode',
      message: 'Invalid barcode format',
    };
  }

  // ── Step 2: Check cache ───────────────────────────────────────
  const cached = getCached(barcode);
  if (cached) {
    logger.debug('Product cache hit', { barcode });
    return { status: 'found', product: cached };
  }

  // ── Step 3: Fetch from API ────────────────────────────────────
  const url = `${config.apiBaseUrl}/api/v2/product/${barcode}.json?fields=${API_FIELDS}`;
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), config.apiTimeoutMs);

  let response: Response;

  try {
    response = await fetch(url, {
      method: 'GET',
      headers: {
        'User-Agent': 'NutriScan/1.0 (https://github.com/nutriscan)',
        'Accept': 'application/json',
      },
      signal: controller.signal,
    });
  } catch (error: unknown) {
    clearTimeout(timeoutId);

    if (error instanceof Error && error.name === 'AbortError') {
      logger.warn('Product lookup timed out', { barcode });
      return {
        status: 'error',
        errorKind: 'timeout',
        message: 'The request timed out. Please try again.',
      };
    }

    logger.warn('Product lookup network error', { barcode });
    return {
      status: 'error',
      errorKind: 'network',
      message: 'Unable to connect. Please check your internet connection and try again.',
    };
  } finally {
    clearTimeout(timeoutId);
  }

  // ── Step 4: Parse JSON (regardless of HTTP status) ────────────
  // Open Food Facts reports an unknown barcode in two different ways
  // depending on the endpoint/API version: HTTP 200 with `status: 0`, or
  // HTTP 404 with a JSON body. Both mean "not in the database" and must NOT
  // be shown to the user as a failed scan.
  let data: RawAPIResponse | null = null;
  try {
    data = (await response.json()) as RawAPIResponse;
  } catch {
    data = null;
  }

  // ── Step 5: Classify the response ─────────────────────────────
  if (response.status === 404) {
    logger.debug('Product not found (HTTP 404)', { barcode });
    return { status: 'not_found', barcode };
  }

  if (!response.ok) {
    logger.warn('Product lookup server error', { barcode, status: response.status });
    return {
      status: 'error',
      errorKind: 'server',
      message: 'Something went wrong. Please try again later.',
    };
  }

  if (data === null || typeof data !== 'object') {
    logger.warn('Product lookup invalid JSON', { barcode });
    return {
      status: 'error',
      errorKind: 'invalid_response',
      message: 'Received an invalid response. Please try again.',
    };
  }

  // ── Step 6: Check product status ──────────────────────────────
  if (data.status !== 1 || !data.product) {
    logger.debug('Product not found', { barcode });
    return { status: 'not_found', barcode };
  }

  // ── Step 7: Map and cache ─────────────────────────────────────
  const product = mapRawToProduct(data.product, barcode);

  setCached(barcode, product);
  logger.debug('Product found and cached', { barcode, name: product.name });

  return { status: 'found', product };
}

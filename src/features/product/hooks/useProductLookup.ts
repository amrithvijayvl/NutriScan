/**
 * NutriScan — Product Lookup Hook
 *
 * Manages the async lifecycle of looking up a product by barcode:
 *   loading → found / not_found / error
 *
 * Prevents duplicate concurrent requests and provides a retry function.
 */
import { useState, useEffect, useCallback, useRef } from 'react';
import { lookupProduct } from '../../../services/openFoodFacts';
import type { Product, ProductLookupErrorKind } from '../../../services/openFoodFacts';
import { logger } from '../../../lib/logger';

export type ProductLookupState = 'loading' | 'found' | 'not_found' | 'error';

interface UseProductLookupResult {
  /** Current lookup state */
  state: ProductLookupState;
  /** The product data (only when state === 'found') */
  product: Product | null;
  /** Error kind (only when state === 'error') */
  errorKind: ProductLookupErrorKind | null;
  /** User-friendly error message (only when state === 'error') */
  errorMessage: string | null;
  /** Retry the lookup */
  retry: () => void;
}

interface UseProductLookupOptions {
  /** A locally persisted product snapshot, used without a network request. */
  initialProduct?: Product | null;
  /** Wait for an external data source before beginning a lookup. */
  enabled?: boolean;
}

export function useProductLookup(
  barcode: string,
  { initialProduct = null, enabled = true }: UseProductLookupOptions = {},
): UseProductLookupResult {
  const [state, setState] = useState<ProductLookupState>('loading');
  const [product, setProduct] = useState<Product | null>(null);
  const [errorKind, setErrorKind] = useState<ProductLookupErrorKind | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [retryCount, setRetryCount] = useState(0);

  // Track whether the component is still mounted to prevent state updates after unmount
  const isMountedRef = useRef(true);
  // Track current barcode to prevent stale responses
  const currentBarcodeRef = useRef(barcode);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  useEffect(() => {
    currentBarcodeRef.current = barcode;

    // Reset state for new lookup
    setState('loading');
    setProduct(null);
    setErrorKind(null);
    setErrorMessage(null);

    if (!enabled) return;

    if (initialProduct) {
      setProduct(initialProduct);
      setState('found');
      return;
    }

    let cancelled = false;

    async function performLookup(): Promise<void> {
      try {
        const result = await lookupProduct(barcode);

        // Guard against stale responses and unmounted components
        if (cancelled || !isMountedRef.current || currentBarcodeRef.current !== barcode) {
          return;
        }

        switch (result.status) {
          case 'found':
            setProduct(result.product);
            setState('found');
            break;

          case 'not_found':
            setState('not_found');
            break;

          case 'error':
            setErrorKind(result.errorKind);
            setErrorMessage(result.message);
            setState('error');
            break;
        }
      } catch (error: unknown) {
        if (cancelled || !isMountedRef.current) return;

        logger.error('Unexpected error during product lookup', {
          barcode,
          error: error instanceof Error ? error.message : 'Unknown',
        });

        setErrorKind('network');
        setErrorMessage('An unexpected error occurred. Please try again.');
        setState('error');
      }
    }

    performLookup();

    return () => {
      cancelled = true;
    };
  }, [barcode, enabled, initialProduct, retryCount]);

  const retry = useCallback(() => {
    setRetryCount((prev) => prev + 1);
  }, []);

  return {
    state,
    product,
    errorKind,
    errorMessage,
    retry,
  };
}

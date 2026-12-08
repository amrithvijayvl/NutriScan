/**
 * NutriScan — Scanner State Machine Hook
 *
 * Manages the full lifecycle of a barcode scan:
 *   idle → processing → navigating → (reset on focus)
 *
 * Uses refs for synchronous state checks to prevent race conditions
 * from rapid camera frame callbacks.
 */
import { useCallback, useRef } from 'react';
import { useFocusEffect } from 'expo-router';
import { router } from 'expo-router';
import type { BarcodeScanningResult } from 'expo-camera';

import { validateScannedBarcode } from '../services/barcodeValidator';
import { useScanGuard } from './useScanGuard';
import { logger } from '../../../lib/logger';

type ScannerState = 'idle' | 'processing' | 'navigating';

interface UseScannerOptions {
  /** Whether the scanner is enabled. Set to false to pause scanning. */
  enabled?: boolean;
  /** Optional custom handler called upon successful barcode validation */
  onScanSuccess?: (barcode: string) => void;
}

interface UseScannerResult {
  /** Callback to pass to CameraView's onBarcodeScanned */
  handleBarcodeScanned: (result: BarcodeScanningResult) => void;
  /** Current scanner state for UI feedback */
  scannerState: React.MutableRefObject<ScannerState>;
  /** Manually reset the scanner to idle */
  resetScanner: () => void;
}

export function useScanner(options: UseScannerOptions = {}): UseScannerResult {
  const { enabled = true, onScanSuccess } = options;

  const stateRef = useRef<ScannerState>('idle');
  const isMountedRef = useRef(true);
  const { isDuplicate, markProcessed, reset: resetGuard } = useScanGuard();

  // Reset scanner state when screen gains focus
  useFocusEffect(
    useCallback(() => {
      isMountedRef.current = true;
      stateRef.current = 'idle';
      resetGuard();

      return () => {
        isMountedRef.current = false;
      };
    }, [resetGuard]),
  );

  const resetScanner = useCallback(() => {
    stateRef.current = 'idle';
    resetGuard();
  }, [resetGuard]);

  const handleBarcodeScanned = useCallback(
    (result: BarcodeScanningResult) => {
      // Gate 1: Scanner must be enabled
      if (!enabled) return;

      // Gate 2: Must be in idle state (prevents duplicate processing)
      if (stateRef.current !== 'idle') return;

      // Gate 3: Component must still be mounted
      if (!isMountedRef.current) return;

      const { data, type } = result;

      // Gate 4: Duplicate check
      if (isDuplicate(data)) return;

      // Transition: idle → processing
      stateRef.current = 'processing';

      // Validate the barcode
      const validation = validateScannedBarcode(data, type);

      if (!validation.valid) {
        logger.debug('Barcode validation failed', { reason: validation.reason });
        // Return to idle to allow scanning another barcode
        stateRef.current = 'idle';
        return;
      }

      // Mark as processed to prevent immediate re-detection
      markProcessed(validation.value);

      // Transition: processing → navigating
      stateRef.current = 'navigating';

      if (onScanSuccess) {
        onScanSuccess(validation.value);
        return;
      }

      // Navigate to product screen with barcode for API lookup
      // The barcode value is passed as a string to preserve leading zeros
      router.push({
        pathname: '/product',
        params: {
          barcode: validation.value,
        },
      });
    },
    [enabled, isDuplicate, markProcessed, onScanSuccess],
  );

  return {
    handleBarcodeScanned,
    scannerState: stateRef,
    resetScanner,
  };
}

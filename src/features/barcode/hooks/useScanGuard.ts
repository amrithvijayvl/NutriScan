/**
 * NutriScan — Scan Guard Hook
 *
 * Prevents duplicate processing of the same barcode from rapid
 * camera frame detections. Uses ref-based tracking for synchronous
 * checks without triggering re-renders.
 */
import { useCallback, useRef } from 'react';

interface ScanGuardOptions {
  /** Cooldown period in ms before the same barcode can be re-accepted. Default: 3000 */
  cooldownMs?: number;
}

export interface ScanGuardResult {
  /** Returns true if this value was recently processed and should be ignored */
  isDuplicate: (value: string) => boolean;
  /** Records a value as processed */
  markProcessed: (value: string) => void;
  /** Clears the guard for a fresh scanning session */
  reset: () => void;
}

export function useScanGuard(options: ScanGuardOptions = {}): ScanGuardResult {
  const { cooldownMs = 3000 } = options;

  const lastValueRef = useRef<string | null>(null);
  const lastTimestampRef = useRef<number>(0);

  const isDuplicate = useCallback(
    (value: string): boolean => {
      if (lastValueRef.current !== value) {
        return false;
      }
      const elapsed = Date.now() - lastTimestampRef.current;
      return elapsed < cooldownMs;
    },
    [cooldownMs],
  );

  const markProcessed = useCallback((value: string): void => {
    lastValueRef.current = value;
    lastTimestampRef.current = Date.now();
  }, []);

  const reset = useCallback((): void => {
    lastValueRef.current = null;
    lastTimestampRef.current = 0;
  }, []);

  return { isDuplicate, markProcessed, reset };
}

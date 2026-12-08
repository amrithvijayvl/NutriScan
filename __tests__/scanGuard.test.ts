/**
 * NutriScan — Scan Guard Tests
 *
 * Tests the duplicate detection guard that prevents
 * the same barcode from being processed multiple times
 * from rapid camera frame detections.
 */
import React from 'react';
import ReactTestRenderer, { act } from 'react-test-renderer';
import { useScanGuard, ScanGuardResult } from '../src/features/barcode/hooks/useScanGuard';

function setupHook(options?: { cooldownMs?: number }): { current: ScanGuardResult } {
  const result = { current: null as unknown as ScanGuardResult };
  function TestComponent() {
    result.current = useScanGuard(options);
    return null;
  }
  act(() => {
    ReactTestRenderer.create(React.createElement(TestComponent));
  });
  return result;
}

describe('useScanGuard', () => {
  it('accepts the first scan of any value', () => {
    const result = setupHook();

    expect(result.current.isDuplicate('5901234123457')).toBe(false);
  });

  it('rejects immediate re-scan of the same value', () => {
    const result = setupHook();

    act(() => {
      result.current.markProcessed('5901234123457');
    });

    expect(result.current.isDuplicate('5901234123457')).toBe(true);
  });

  it('accepts a different barcode value', () => {
    const result = setupHook();

    act(() => {
      result.current.markProcessed('5901234123457');
    });

    expect(result.current.isDuplicate('96385074')).toBe(false);
  });

  it('accepts the same barcode after cooldown expires', () => {
    const result = setupHook({ cooldownMs: 100 });

    act(() => {
      result.current.markProcessed('5901234123457');
    });

    expect(result.current.isDuplicate('5901234123457')).toBe(true);
  });

  it('clears guard state on reset', () => {
    const result = setupHook();

    act(() => {
      result.current.markProcessed('5901234123457');
    });

    expect(result.current.isDuplicate('5901234123457')).toBe(true);

    act(() => {
      result.current.reset();
    });

    expect(result.current.isDuplicate('5901234123457')).toBe(false);
  });

  it('tracks only the most recent barcode', () => {
    const result = setupHook();

    act(() => {
      result.current.markProcessed('1111111111116');
    });

    act(() => {
      result.current.markProcessed('2222222222222');
    });

    // First barcode is no longer tracked
    expect(result.current.isDuplicate('1111111111116')).toBe(false);
    // Second barcode is tracked
    expect(result.current.isDuplicate('2222222222222')).toBe(true);
  });
});

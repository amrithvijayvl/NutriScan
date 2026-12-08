/**
 * NutriScan — Comparison Context & State Management
 *
 * Provides reactive session state for up to three product comparison slots.
 *
 * Responsibilities:
 *  - Slot state machines (empty, looking_up, evaluating, ready, error, duplicate)
 *  - Retaining first product from single scan ("Compare This Product")
 *  - Duplicate barcode prevention across slots
 *  - Graceful error recovery (retry, replace, remove)
 *  - Applying shared session health profiles to all compared products
 */

import React, { createContext, useContext, useState, useCallback, useMemo } from 'react';
import type { Product } from '../../../services/openFoodFacts';
import { lookupProduct } from '../../../services/openFoodFacts';
import { evaluateProduct, createEngineInput } from '../../../engine/evaluator';
import type { EvaluationResult, HealthProfile } from '../../../engine/types';
import type { ComparisonSlot } from '../types';

interface ComparisonContextValue {
  readonly slots: readonly [ComparisonSlot, ComparisonSlot, ComparisonSlot];
  readonly activeProfile: HealthProfile;
  readonly readyCount: number;
  readonly canCompare: boolean;
  readonly initSessionWithProduct: (product: Product, evaluation: EvaluationResult) => void;
  readonly clearSession: () => void;
  readonly restoreSession: (products: readonly Product[], profile: HealthProfile) => void;
  readonly addBarcodeToSlot: (slotIndex: number, barcode: string) => Promise<void>;
  readonly retrySlot: (slotIndex: number) => Promise<void>;
  readonly removeSlot: (slotIndex: number) => void;
  readonly setProfile: (profile: HealthProfile) => void;
}

const ComparisonContext = createContext<ComparisonContextValue | null>(null);

function createEmptySlot(index: number): ComparisonSlot {
  return {
    id: `slot-${index}`,
    slotIndex: index,
    status: 'empty',
    barcode: null,
    product: null,
    evaluation: null,
    error: null,
  };
}

export function ComparisonProvider({
  children,
}: {
  children: React.ReactNode;
}): React.JSX.Element {
  const [slots, setSlots] = useState<readonly [ComparisonSlot, ComparisonSlot, ComparisonSlot]>([
    createEmptySlot(0),
    createEmptySlot(1),
    createEmptySlot(2),
  ]);
  const [activeProfile, setActiveProfile] = useState<HealthProfile>('general');

  // Count ready slots
  const readyCount = useMemo(() => {
    return slots.filter((s) => s.status === 'ready' && s.product !== null && s.evaluation !== null)
      .length;
  }, [slots]);

  const canCompare = readyCount >= 2;

  // Initialize session with Product A from Single Scan
  const initSessionWithProduct = useCallback(
    (product: Product, evaluation: EvaluationResult) => {
      setSlots([
        {
          id: 'slot-0',
          slotIndex: 0,
          status: 'ready',
          barcode: product.barcode,
          product,
          evaluation,
          error: null,
        },
        createEmptySlot(1),
        createEmptySlot(2),
      ]);
    },
    [],
  );

  // Re-open a comparison from history. Products are re-evaluated with the
  // installed rule engine so scores never come from an older rule version.
  const restoreSession = useCallback(
    (products: readonly Product[], profile: HealthProfile) => {
      const next = [0, 1, 2].map((index): ComparisonSlot => {
        const product = products[index];
        if (!product) return createEmptySlot(index);
        return {
          id: `slot-${index}`,
          slotIndex: index,
          status: 'ready',
          barcode: product.barcode,
          product,
          evaluation: evaluateProduct(createEngineInput(product), profile),
          error: null,
        };
      }) as unknown as [ComparisonSlot, ComparisonSlot, ComparisonSlot];
      setActiveProfile(profile);
      setSlots(next);
    },
    [],
  );

  // Clear all slots
  const clearSession = useCallback(() => {
    setSlots([createEmptySlot(0), createEmptySlot(1), createEmptySlot(2)]);
  }, []);

  // Remove a single slot without corrupting others
  const removeSlot = useCallback((slotIndex: number) => {
    setSlots((prev) => {
      const next = [...prev] as [ComparisonSlot, ComparisonSlot, ComparisonSlot];
      const slot = next[slotIndex];
      if (slot) {
        next[slotIndex] = createEmptySlot(slotIndex);
      }
      return next;
    });
  }, []);

  // Set health profile and re-evaluate all ready slots
  const setProfile = useCallback((profile: HealthProfile) => {
    setActiveProfile(profile);
    setSlots((prev) => {
      return prev.map((s) => {
        if (s.status === 'ready' && s.product) {
          const input = createEngineInput(s.product);
          const evaluation = evaluateProduct(input, profile);
          return { ...s, evaluation };
        }
        return s;
      }) as unknown as [ComparisonSlot, ComparisonSlot, ComparisonSlot];
    });
  }, []);

  // Add or update a barcode in a specific slot
  const addBarcodeToSlot = useCallback(
    async (slotIndex: number, rawBarcode: string) => {
      const barcode = rawBarcode.trim();

      // 1. Check for duplicates in other slots
      const isDuplicate = slots.some(
        (s) =>
          s.slotIndex !== slotIndex &&
          s.barcode === barcode &&
          (s.status === 'ready' || s.status === 'looking_up'),
      );

      if (isDuplicate) {
        setSlots((prev) => {
          const next = [...prev] as [ComparisonSlot, ComparisonSlot, ComparisonSlot];
          next[slotIndex] = {
            id: `slot-${slotIndex}`,
            slotIndex,
            status: 'duplicate',
            barcode,
            product: null,
            evaluation: null,
            error: 'This barcode is already included in your comparison. Please scan a different product.',
          };
          return next;
        });
        return;
      }

      // 2. Set slot to looking_up
      setSlots((prev) => {
        const next = [...prev] as [ComparisonSlot, ComparisonSlot, ComparisonSlot];
        next[slotIndex] = {
          id: `slot-${slotIndex}`,
          slotIndex,
          status: 'looking_up',
          barcode,
          product: null,
          evaluation: null,
          error: null,
        };
        return next;
      });

      // 3. Perform Lookup
      try {
        const lookup = await lookupProduct(barcode);

        if (lookup.status === 'not_found') {
          setSlots((prev) => {
            const next = [...prev] as [ComparisonSlot, ComparisonSlot, ComparisonSlot];
            next[slotIndex] = {
              id: `slot-${slotIndex}`,
              slotIndex,
              status: 'error',
              barcode,
              product: null,
              evaluation: null,
              error: `Product with barcode ${barcode} was not found.`,
            };
            return next;
          });
          return;
        }

        if (lookup.status === 'error') {
          setSlots((prev) => {
            const next = [...prev] as [ComparisonSlot, ComparisonSlot, ComparisonSlot];
            next[slotIndex] = {
              id: `slot-${slotIndex}`,
              slotIndex,
              status: 'error',
              barcode,
              product: null,
              evaluation: null,
              error: lookup.message,
            };
            return next;
          });
          return;
        }

        // 4. Evaluating
        const product = lookup.product;

        setSlots((prev) => {
          const next = [...prev] as [ComparisonSlot, ComparisonSlot, ComparisonSlot];
          next[slotIndex] = {
            id: `slot-${slotIndex}`,
            slotIndex,
            status: 'evaluating',
            barcode,
            product,
            evaluation: null,
            error: null,
          };
          return next;
        });

        const engineInput = createEngineInput(product);
        const evaluation = evaluateProduct(engineInput, activeProfile);

        // 5. Ready
        setSlots((prev) => {
          const next = [...prev] as [ComparisonSlot, ComparisonSlot, ComparisonSlot];
          next[slotIndex] = {
            id: `slot-${slotIndex}`,
            slotIndex,
            status: 'ready',
            barcode,
            product,
            evaluation,
            error: null,
          };
          return next;
        });
      } catch (err) {
        setSlots((prev) => {
          const next = [...prev] as [ComparisonSlot, ComparisonSlot, ComparisonSlot];
          next[slotIndex] = {
            id: `slot-${slotIndex}`,
            slotIndex,
            status: 'error',
            barcode,
            product: null,
            evaluation: null,
            error: err instanceof Error ? err.message : 'Failed to look up product.',
          };
          return next;
        });
      }
    },
    [slots, activeProfile],
  );

  // Retry lookup for a slot that errored
  const retrySlot = useCallback(
    async (slotIndex: number) => {
      const current = slots[slotIndex];
      if (current && current.barcode) {
        await addBarcodeToSlot(slotIndex, current.barcode);
      }
    },
    [slots, addBarcodeToSlot],
  );

  const value = useMemo<ComparisonContextValue>(() => {
    return {
      slots,
      activeProfile,
      readyCount,
      canCompare,
      initSessionWithProduct,
      clearSession,
      restoreSession,
      addBarcodeToSlot,
      retrySlot,
      removeSlot,
      setProfile,
    };
  }, [
    slots,
    activeProfile,
    readyCount,
    canCompare,
    initSessionWithProduct,
    clearSession,
    restoreSession,
    addBarcodeToSlot,
    retrySlot,
    removeSlot,
    setProfile,
  ]);

  return <ComparisonContext.Provider value={value}>{children}</ComparisonContext.Provider>;
}

export function useComparison(): ComparisonContextValue {
  const context = useContext(ComparisonContext);
  if (!context) {
    throw new Error('useComparison must be used within a ComparisonProvider');
  }
  return context;
}

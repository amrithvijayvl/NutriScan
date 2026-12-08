/** Dedicated scanner route retained for comparison and manual scan flows. */
import React, { useCallback } from 'react';
import { StyleSheet, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';

import { LiveBarcodeScanner } from '../src/components/scanner/LiveBarcodeScanner';
import { useComparison } from '../src/features/comparison/context/ComparisonContext';

export default function ScannerScreen(): React.JSX.Element {
  const params = useLocalSearchParams<{ target?: string; slot?: string }>();
  const isCompare = params.target === 'compare';
  const slotIndex = params.slot ? parseInt(params.slot, 10) : 0;
  const { addBarcodeToSlot } = useComparison();

  const handleScanSuccess = useCallback(
    (barcode: string) => {
      if (isCompare) {
        addBarcodeToSlot(slotIndex, barcode);
        router.back();
      }
    },
    [addBarcodeToSlot, isCompare, slotIndex],
  );

  const handleManualEntry = useCallback(() => {
    router.push({
      pathname: '/manual-entry',
      params: isCompare ? { target: 'compare', slot: String(slotIndex) } : {},
    });
  }, [isCompare, slotIndex]);

  return (
    <View style={styles.container}>
      <LiveBarcodeScanner
        onScanSuccess={isCompare ? handleScanSuccess : undefined}
        onBack={() => router.back()}
        onManualEntry={handleManualEntry}
        showControls
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#000' },
});

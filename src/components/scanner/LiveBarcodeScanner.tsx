/** Shared camera preview used by the home screen and comparison scanner. */
import React, { useEffect, useRef, useState } from 'react';
import { AppState, type AppStateStatus, StyleSheet, Text, View } from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { useIsFocused } from 'expo-router';

import { useScanner } from '../../features/barcode/hooks/useScanner';
import { SUPPORTED_EXPO_BARCODE_TYPES } from '../../features/barcode/constants/barcodeFormats';
import { colors } from '../../theme/colors';
import { spacing } from '../../theme/spacing';
import { typography as typo } from '../../theme/typography';
import { Button } from '../ui/Button';
import { PermissionGate } from './PermissionGate';
import { ScannerControls } from './ScannerControls';
import { ScannerOverlay } from './ScannerOverlay';

interface LiveBarcodeScannerProps {
  onScanSuccess?: (barcode: string) => void;
  onBack?: () => void;
  onManualEntry?: () => void;
  showControls?: boolean;
  instruction?: string;
}

export function LiveBarcodeScanner({
  onScanSuccess,
  onBack,
  onManualEntry,
  showControls = false,
  instruction = 'Place a barcode inside the frame to scan.',
}: LiveBarcodeScannerProps): React.JSX.Element {
  const [permission, requestPermission] = useCameraPermissions();
  const [torchEnabled, setTorchEnabled] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [cameraKey, setCameraKey] = useState(0);
  const requestedAutomatically = useRef(false);
  const [isAppActive, setIsAppActive] = useState(AppState.currentState === 'active');
  const isFocused = useIsFocused();

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (nextState: AppStateStatus) => {
      setIsAppActive(nextState === 'active');
    });
    return () => subscription.remove();
  }, []);

  useEffect(() => {
    if (
      isFocused &&
      permission &&
      !permission.granted &&
      permission.status === 'undetermined' &&
      !requestedAutomatically.current
    ) {
      requestedAutomatically.current = true;
      void requestPermission();
    }
  }, [isFocused, permission, requestPermission]);

  const enabled = isFocused && isAppActive && permission?.granted === true && !cameraError;
  const { handleBarcodeScanned, scannerState } = useScanner({ enabled, onScanSuccess });
  const statusMessage =
    scannerState.current === 'processing'
      ? 'Processing barcode…'
      : scannerState.current === 'navigating'
      ? 'Barcode found'
      : instruction;

  if (cameraError) {
    return (
      <View style={styles.errorContainer}>
        <Text style={styles.errorTitle}>Camera unavailable</Text>
        <Text style={styles.errorText}>{cameraError}</Text>
        <Button
          title="Retry Camera"
          onPress={() => {
            setCameraError(null);
            setCameraKey((value) => value + 1);
          }}
          variant="secondary"
          icon="refresh-outline"
        />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <PermissionGate
        permission={permission}
        onRequestPermission={requestPermission}
        onManualEntry={onManualEntry}
        onBack={onBack}
        compact={!showControls}
      >
        <CameraView
          key={cameraKey}
          style={styles.camera}
          active={enabled}
          facing="back"
          enableTorch={torchEnabled}
          barcodeScannerSettings={{ barcodeTypes: [...SUPPORTED_EXPO_BARCODE_TYPES] }}
          onBarcodeScanned={enabled ? handleBarcodeScanned : undefined}
          onMountError={(event) => setCameraError(event.message)}
        />
        <ScannerOverlay statusMessage={statusMessage} />
        {showControls && onBack && onManualEntry && (
          <ScannerControls
            onBack={onBack}
            onToggleTorch={() => setTorchEnabled((value) => !value)}
            onManualEntry={onManualEntry}
            torchEnabled={torchEnabled}
          />
        )}
      </PermissionGate>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#000' },
  camera: { flex: 1 },
  errorContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.neutral[50],
    padding: spacing.xl,
    gap: spacing.md,
  },
  errorTitle: { ...typo.headingMd, color: colors.neutral[800], textAlign: 'center' },
  errorText: { ...typo.bodyMd, color: colors.neutral[600], textAlign: 'center' },
});

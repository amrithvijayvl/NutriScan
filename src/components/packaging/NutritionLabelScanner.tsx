/**
 * NutriScan — Nutrition Label Camera Scanner
 *
 * Camera viewfinder tailored for capturing Nutrition Facts panels from packaging:
 *  - Grid and column alignment reticle (Per 100g / Per serving)
 *  - Single or multi capture support
 *  - Torch toggle
 *  - Quick manual input alternative
 */
import React, { useState, useRef, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Alert,
  AppState,
  type AppStateStatus,
} from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { useIsFocused } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { PermissionGate } from '../scanner/PermissionGate';
import { colors } from '../../theme/colors';
import { fontFamily, fontSize } from '../../theme/typography';
import { spacing, borderRadius } from '../../theme/spacing';
import type { CapturedPackagingPhoto } from '../../services/ocr/types';

interface NutritionLabelScannerProps {
  readonly onCaptureComplete: (photo: CapturedPackagingPhoto) => void;
  readonly onManualInputSelect?: () => void;
  readonly onBack?: () => void;
}

export function NutritionLabelScanner({
  onCaptureComplete,
  onManualInputSelect,
  onBack,
}: NutritionLabelScannerProps): React.JSX.Element {
  const [permission, requestPermission] = useCameraPermissions();
  const [torchEnabled, setTorchEnabled] = useState(false);
  const [isProcessingCapture, setIsProcessingCapture] = useState(false);

  const isFocused = useIsFocused();
  const [isAppActive, setIsAppActive] = useState(AppState.currentState === 'active');
  const cameraRef = useRef<CameraView | null>(null);

  useEffect(() => {
    const sub = AppState.addEventListener('change', (next: AppStateStatus) => {
      setIsAppActive(next === 'active');
    });
    return () => sub.remove();
  }, []);

  const handleCapturePhoto = useCallback(async () => {
    if (isProcessingCapture) return;
    setIsProcessingCapture(true);

    try {
      if (!cameraRef.current) {
        throw new Error('The camera is still starting. Please try again.');
      }
      const photo = await cameraRef.current.takePictureAsync({
        quality: 0.85,
        skipProcessing: true,
      });
      if (!photo?.uri) {
        throw new Error('The camera did not return an image. Please try again.');
      }

      const capture: CapturedPackagingPhoto = {
        id: `nutrition-img-${Date.now()}`,
        uri: photo.uri,
        rotationDegrees: 0,
        sectionName: 'Nutrition Facts',
      };

      onCaptureComplete(capture);
    } catch (error: unknown) {
      Alert.alert(
        'Unable to capture photo',
        error instanceof Error
          ? error.message
          : 'An unexpected camera error occurred. Please try again.',
      );
    } finally {
      setIsProcessingCapture(false);
    }
  }, [isProcessingCapture, onCaptureComplete]);

  if (!permission?.granted) {
    return (
      <View style={styles.container}>
        <PermissionGate
          permission={permission}
          onRequestPermission={requestPermission}
          onManualEntry={onManualInputSelect}
          onBack={onBack}
        >
          <View />
        </PermissionGate>
      </View>
    );
  }

  const cameraActive = isFocused && isAppActive;

  return (
    <View style={styles.container} testID="nutrition-label-scanner">
      {cameraActive && (
        <CameraView ref={cameraRef} style={StyleSheet.absoluteFill} enableTorch={torchEnabled} />
      )}

      {/* Top Header */}
      <View style={styles.topBar}>
        {onBack && (
          <TouchableOpacity
            style={styles.iconButton}
            onPress={onBack}
            testID="nutrition-scanner-back"
          >
            <Ionicons name="arrow-back" size={24} color="#FFFFFF" />
          </TouchableOpacity>
        )}

        <View style={styles.headerTitleGroup}>
          <Text style={styles.headerTitle}>Scan Nutrition Table</Text>
          <Text style={styles.headerSubtitle}>Fit table columns into the frame</Text>
        </View>

        <TouchableOpacity style={styles.iconButton} onPress={() => setTorchEnabled((t) => !t)}>
          <Ionicons
            name={torchEnabled ? 'flash' : 'flash-off-outline'}
            size={22}
            color={torchEnabled ? colors.warning.main : '#FFFFFF'}
          />
        </TouchableOpacity>
      </View>

      {/* Center Reticle Frame with Column Guidelines */}
      <View style={styles.reticleContainer} pointerEvents="none">
        <View style={styles.reticleFrame}>
          {/* Subtle column guide lines */}
          <View style={styles.guidelineRow}>
            <View style={styles.guidelineLabelCol}>
              <Text style={styles.guidelineHeader}>Nutrient</Text>
            </View>
            <View style={styles.guidelineValueCol}>
              <Text style={styles.guidelineHeader}>Per 100g / Serving</Text>
            </View>
          </View>

          <View style={styles.reticleDottedLine} />

          <View style={[styles.corner, styles.cornerTL]} />
          <View style={[styles.corner, styles.cornerTR]} />
          <View style={[styles.corner, styles.cornerBL]} />
          <View style={[styles.corner, styles.cornerBR]} />

          <View style={styles.instructionBadge}>
            <Ionicons name="nutrition-outline" size={16} color="#FFFFFF" />
            <Text style={styles.instructionText}>
              Ensure Energy, Fat, Carbs, Sugars, Protein & Salt are visible
            </Text>
          </View>
        </View>
      </View>

      {/* Bottom Controls */}
      <View style={styles.bottomControls}>
        <View style={styles.shutterRow}>
          {onManualInputSelect ? (
            <TouchableOpacity
              style={styles.sideOptionBtn}
              onPress={onManualInputSelect}
              testID="nutrition-manual-entry-option"
            >
              <Ionicons name="keypad-outline" size={20} color="#FFFFFF" />
              <Text style={styles.sideOptionText}>Enter Numbers</Text>
            </TouchableOpacity>
          ) : (
            <View style={styles.sideOptionPlaceholder} />
          )}

          {/* Capture Shutter Button */}
          <TouchableOpacity
            style={[styles.shutterButton, isProcessingCapture && styles.shutterButtonDisabled]}
            onPress={handleCapturePhoto}
            disabled={isProcessingCapture}
            testID="nutrition-capture-button"
          >
            <View style={styles.shutterInner} />
          </TouchableOpacity>

          <View style={styles.sideOptionPlaceholder} />
        </View>

        <Text style={styles.bottomHelpText}>
          Hold still until text is sharp and numbers are readable
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000000',
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.md,
    paddingTop: spacing.xl,
    paddingBottom: spacing.sm,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    zIndex: 10,
  },
  iconButton: {
    width: 44,
    height: 44,
    borderRadius: borderRadius.full,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitleGroup: {
    alignItems: 'center',
  },
  headerTitle: {
    fontFamily: fontFamily.bold,
    fontSize: fontSize.md,
    color: '#FFFFFF',
  },
  headerSubtitle: {
    fontFamily: fontFamily.regular,
    fontSize: fontSize.xs,
    color: 'rgba(255, 255, 255, 0.8)',
  },
  reticleContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.lg,
  },
  reticleFrame: {
    width: '100%',
    height: 260,
    borderRadius: borderRadius.lg,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.4)',
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.sm,
  },
  guidelineRow: {
    flexDirection: 'row',
    width: '100%',
    paddingHorizontal: spacing.sm,
    paddingTop: 4,
    opacity: 0.7,
  },
  guidelineLabelCol: {
    flex: 1.2,
  },
  guidelineValueCol: {
    flex: 1,
    alignItems: 'flex-end',
  },
  guidelineHeader: {
    fontFamily: fontFamily.semiBold,
    fontSize: 10,
    color: '#FFFFFF',
    textTransform: 'uppercase',
  },
  reticleDottedLine: {
    width: '90%',
    height: 1,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.25)',
    borderStyle: 'dashed',
  },
  corner: {
    position: 'absolute',
    width: 24,
    height: 24,
    borderColor: colors.primary[400],
  },
  cornerTL: {
    top: -2,
    left: -2,
    borderTopWidth: 3,
    borderLeftWidth: 3,
    borderTopLeftRadius: borderRadius.md,
  },
  cornerTR: {
    top: -2,
    right: -2,
    borderTopWidth: 3,
    borderRightWidth: 3,
    borderTopRightRadius: borderRadius.md,
  },
  cornerBL: {
    bottom: -2,
    left: -2,
    borderBottomWidth: 3,
    borderLeftWidth: 3,
    borderBottomLeftRadius: borderRadius.md,
  },
  cornerBR: {
    bottom: -2,
    right: -2,
    borderBottomWidth: 3,
    borderRightWidth: 3,
    borderBottomRightRadius: borderRadius.md,
  },
  instructionBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(0, 0, 0, 0.65)',
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
    borderRadius: borderRadius.full,
  },
  instructionText: {
    fontFamily: fontFamily.medium,
    fontSize: 10,
    color: '#FFFFFF',
    textAlign: 'center',
  },
  bottomControls: {
    backgroundColor: 'rgba(0, 0, 0, 0.85)',
    paddingTop: spacing.md,
    paddingBottom: spacing['2xl'],
    paddingHorizontal: spacing.lg,
    gap: spacing.xs,
    alignItems: 'center',
  },
  shutterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    width: '100%',
  },
  sideOptionBtn: {
    alignItems: 'center',
    justifyContent: 'center',
    width: 80,
    gap: 2,
  },
  sideOptionText: {
    fontFamily: fontFamily.medium,
    fontSize: 11,
    color: '#FFFFFF',
  },
  sideOptionPlaceholder: {
    width: 80,
  },
  shutterButton: {
    width: 68,
    height: 68,
    borderRadius: 34,
    backgroundColor: 'rgba(255, 255, 255, 0.3)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 3,
    borderColor: '#FFFFFF',
  },
  shutterButtonDisabled: {
    opacity: 0.5,
  },
  shutterInner: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: '#FFFFFF',
  },
  bottomHelpText: {
    fontFamily: fontFamily.regular,
    fontSize: 11,
    color: 'rgba(255, 255, 255, 0.7)',
    textAlign: 'center',
    marginTop: 4,
  },
});

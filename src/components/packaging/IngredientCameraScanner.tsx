/**
 * NutriScan — Ingredient Packaging Camera Scanner
 *
 * Camera viewfinder with framing guide for capturing physical packaging ingredient lists:
 *  - Framing overlay & alignment instructions
 *  - Multi-image capture support for long ingredient lists
 *  - Thumbnail strip of captured sections
 *  - Rotate & remove individual captures
 *  - Torch toggle
 *  - Direct manual entry option
 */
import React, { useState, useRef, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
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

interface IngredientCameraScannerProps {
  readonly onCaptureComplete: (photos: CapturedPackagingPhoto[]) => void;
  readonly onManualInputSelect?: () => void;
  readonly onBack?: () => void;
}

export function IngredientCameraScanner({
  onCaptureComplete,
  onManualInputSelect,
  onBack,
}: IngredientCameraScannerProps): React.JSX.Element {
  const [permission, requestPermission] = useCameraPermissions();
  const [torchEnabled, setTorchEnabled] = useState(false);
  const [photos, setPhotos] = useState<CapturedPackagingPhoto[]>([]);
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

      const nextPhoto: CapturedPackagingPhoto = {
        id: `img-${Date.now()}-${photos.length}`,
        uri: photo.uri,
        rotationDegrees: 0,
        sectionName: `Section ${photos.length + 1}`,
      };

      setPhotos((prev) => [...prev, nextPhoto]);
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
  }, [isProcessingCapture, photos.length]);

  const handleRotatePhoto = useCallback((id: string) => {
    setPhotos((prev) =>
      prev.map((p) => {
        if (p.id === id) {
          const nextRotation = (p.rotationDegrees + 90) % 360;
          return { ...p, rotationDegrees: nextRotation };
        }
        return p;
      }),
    );
  }, []);

  const handleRemovePhoto = useCallback((id: string) => {
    setPhotos((prev) => prev.filter((p) => p.id !== id));
  }, []);

  const handleDone = useCallback(() => {
    if (photos.length > 0) {
      onCaptureComplete(photos);
    }
  }, [photos, onCaptureComplete]);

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
    <View style={styles.container} testID="ingredient-camera-scanner">
      {cameraActive && (
        <CameraView ref={cameraRef} style={StyleSheet.absoluteFill} enableTorch={torchEnabled} />
      )}

      {/* Top Header / Nav */}
      <View style={styles.topBar}>
        {onBack && (
          <TouchableOpacity style={styles.iconButton} onPress={onBack} testID="camera-back-button">
            <Ionicons name="arrow-back" size={24} color="#FFFFFF" />
          </TouchableOpacity>
        )}

        <View style={styles.headerTitleGroup}>
          <Text style={styles.headerTitle}>Scan Ingredients</Text>
          <Text style={styles.headerSubtitle}>
            {photos.length === 0
              ? 'Position ingredient list within frame'
              : `${photos.length} photo(s) captured`}
          </Text>
        </View>

        <TouchableOpacity
          style={styles.iconButton}
          onPress={() => setTorchEnabled((t) => !t)}
          testID="camera-torch-button"
        >
          <Ionicons
            name={torchEnabled ? 'flash' : 'flash-off-outline'}
            size={22}
            color={torchEnabled ? colors.warning.main : '#FFFFFF'}
          />
        </TouchableOpacity>
      </View>

      {/* Center Reticle Frame */}
      <View style={styles.reticleContainer} pointerEvents="none">
        <View style={styles.reticleFrame}>
          <View style={[styles.corner, styles.cornerTL]} />
          <View style={[styles.corner, styles.cornerTR]} />
          <View style={[styles.corner, styles.cornerBL]} />
          <View style={[styles.corner, styles.cornerBR]} />

          <View style={styles.instructionBadge}>
            <Ionicons name="scan-outline" size={16} color="#FFFFFF" />
            <Text style={styles.instructionText}>
              Align text horizontally • Keep flat & well-lit
            </Text>
          </View>
        </View>
      </View>

      {/* Multi-image thumbnail strip */}
      {photos.length > 0 && (
        <View style={styles.thumbnailStripContainer} testID="photos-thumbnail-strip">
          <Text style={styles.thumbnailStripLabel}>Captured Sections ({photos.length}):</Text>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.thumbnailList}
          >
            {photos.map((item, index) => (
              <View key={item.id} style={styles.thumbnailCard}>
                <View style={styles.thumbnailPreview}>
                  <Ionicons
                    name="image-outline"
                    size={22}
                    color="#FFFFFF"
                    style={{ transform: [{ rotate: `${item.rotationDegrees}deg` }] }}
                  />
                  <Text style={styles.thumbnailIndex}>#{index + 1}</Text>
                </View>

                <View style={styles.thumbnailActions}>
                  <TouchableOpacity
                    style={styles.thumbnailActionBtn}
                    onPress={() => handleRotatePhoto(item.id)}
                    testID={`rotate-photo-${index}`}
                  >
                    <Ionicons name="refresh-outline" size={14} color="#FFFFFF" />
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={styles.thumbnailActionBtn}
                    onPress={() => handleRemovePhoto(item.id)}
                    testID={`delete-photo-${index}`}
                  >
                    <Ionicons name="trash-outline" size={14} color={colors.error.main} />
                  </TouchableOpacity>
                </View>
              </View>
            ))}
          </ScrollView>
        </View>
      )}

      {/* Bottom Controls */}
      <View style={styles.bottomControls}>
        <View style={styles.shutterRow}>
          {onManualInputSelect && (
            <TouchableOpacity
              style={styles.sideOptionBtn}
              onPress={onManualInputSelect}
              testID="manual-text-entry-option"
            >
              <Ionicons name="create-outline" size={20} color="#FFFFFF" />
              <Text style={styles.sideOptionText}>Type Text</Text>
            </TouchableOpacity>
          )}

          {/* Capture Shutter Button */}
          <TouchableOpacity
            style={[styles.shutterButton, isProcessingCapture && styles.shutterButtonDisabled]}
            onPress={handleCapturePhoto}
            disabled={isProcessingCapture}
            testID="camera-capture-button"
          >
            <View style={styles.shutterInner} />
          </TouchableOpacity>

          {/* Done / Review Button */}
          {photos.length > 0 ? (
            <TouchableOpacity
              style={styles.sideOptionBtn}
              onPress={handleDone}
              testID="camera-review-done-button"
            >
              <Ionicons name="arrow-forward-circle" size={24} color={colors.primary[400]} />
              <Text style={[styles.sideOptionText, { color: colors.primary[400] }]}>
                Review ({photos.length})
              </Text>
            </TouchableOpacity>
          ) : (
            <View style={styles.sideOptionPlaceholder} />
          )}
        </View>

        <Text style={styles.bottomHelpText}>
          Tap capture for each section if ingredients wrap around package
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
    height: 220,
    borderRadius: borderRadius.lg,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.4)',
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'flex-end',
    paddingBottom: spacing.sm,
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
    fontSize: 11,
    color: '#FFFFFF',
  },
  thumbnailStripContainer: {
    backgroundColor: 'rgba(0, 0, 0, 0.75)',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    gap: 4,
  },
  thumbnailStripLabel: {
    fontFamily: fontFamily.semiBold,
    fontSize: 11,
    color: 'rgba(255, 255, 255, 0.9)',
  },
  thumbnailList: {
    gap: spacing.sm,
    paddingVertical: 4,
  },
  thumbnailCard: {
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
    borderRadius: borderRadius.sm,
    padding: 4,
    alignItems: 'center',
    gap: 4,
  },
  thumbnailPreview: {
    width: 52,
    height: 52,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: borderRadius.sm,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  thumbnailIndex: {
    position: 'absolute',
    bottom: 2,
    right: 4,
    fontFamily: fontFamily.bold,
    fontSize: 9,
    color: '#FFFFFF',
  },
  thumbnailActions: {
    flexDirection: 'row',
    gap: 8,
  },
  thumbnailActionBtn: {
    padding: 2,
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

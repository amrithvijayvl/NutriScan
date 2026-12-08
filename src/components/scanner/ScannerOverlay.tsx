/**
 * NutriScan — Scanner Overlay Component
 *
 * Renders a refined scanning guide over the camera preview:
 *   • Semi-transparent darkened overlay outside the scan zone
 *   • Clean rectangular detection area with subtle corner accents
 *   • Scanning guidance text
 *
 * The overlay is purely visual — barcode detection happens in
 * the full camera frame, not just within the guide rectangle.
 */
import React, { useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Dimensions,
  Animated,
} from 'react-native';
import { colors } from '../../theme';
import { typography as typo } from '../../theme/typography';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

// Scan area dimensions — proportional to screen width
const SCAN_AREA_WIDTH = SCREEN_WIDTH * 0.72;
const SCAN_AREA_HEIGHT = SCAN_AREA_WIDTH * 0.45; // Landscape rectangle for barcodes
const CORNER_SIZE = 24;
const CORNER_THICKNESS = 3;
const CORNER_RADIUS = 4;

interface ScannerOverlayProps {
  /** Optional status message below the scan area */
  statusMessage?: string;
}

export function ScannerOverlay({
  statusMessage = 'Align barcode within frame',
}: ScannerOverlayProps): React.JSX.Element {
  const scanLineAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const animation = Animated.loop(
      Animated.sequence([
        Animated.timing(scanLineAnim, {
          toValue: 1,
          duration: 2500,
          useNativeDriver: true,
        }),
        Animated.timing(scanLineAnim, {
          toValue: 0,
          duration: 2500,
          useNativeDriver: true,
        }),
      ]),
    );
    animation.start();

    return () => animation.stop();
  }, [scanLineAnim]);

  const scanLineTranslateY = scanLineAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [-SCAN_AREA_HEIGHT / 2 + 8, SCAN_AREA_HEIGHT / 2 - 8],
  });

  return (
    <View style={styles.container} pointerEvents="none">
      {/* Darkened overlay with transparent cutout */}
      <View style={styles.overlayTop} />
      <View style={styles.middleRow}>
        <View style={styles.overlaySide} />
        <View style={styles.scanArea}>
          {/* Corner accents */}
          <Corner position="topLeft" />
          <Corner position="topRight" />
          <Corner position="bottomLeft" />
          <Corner position="bottomRight" />

          {/* Subtle scanning line */}
          <Animated.View
            style={[
              styles.scanLine,
              { transform: [{ translateY: scanLineTranslateY }] },
            ]}
          />
        </View>
        <View style={styles.overlaySide} />
      </View>
      <View style={styles.overlayBottom}>
        <Text style={styles.statusText}>{statusMessage}</Text>
      </View>
    </View>
  );
}

type CornerPosition = 'topLeft' | 'topRight' | 'bottomLeft' | 'bottomRight';

function Corner({ position }: { position: CornerPosition }): React.JSX.Element {
  const positionStyles = cornerPositions[position];

  return (
    <View style={[styles.corner, positionStyles.container]}>
      <View style={[styles.cornerEdge, positionStyles.horizontal]} />
      <View style={[styles.cornerEdge, positionStyles.vertical]} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: 'center',
    alignItems: 'center',
  },
  overlayTop: {
    flex: 1,
    width: '100%',
    backgroundColor: colors.scanner.overlay,
  },
  middleRow: {
    flexDirection: 'row',
    height: SCAN_AREA_HEIGHT,
  },
  overlaySide: {
    flex: 1,
    backgroundColor: colors.scanner.overlay,
  },
  scanArea: {
    width: SCAN_AREA_WIDTH,
    height: SCAN_AREA_HEIGHT,
    position: 'relative',
    justifyContent: 'center',
    alignItems: 'center',
  },
  overlayBottom: {
    flex: 1,
    width: '100%',
    backgroundColor: colors.scanner.overlay,
    alignItems: 'center',
    paddingTop: 32,
  },
  statusText: {
    ...typo.bodyMd,
    color: colors.scanner.statusText,
    textAlign: 'center',
  },
  scanLine: {
    width: SCAN_AREA_WIDTH - 32,
    height: 1.5,
    backgroundColor: colors.scanner.guideStroke,
    opacity: 0.6,
  },
  corner: {
    position: 'absolute',
    width: CORNER_SIZE,
    height: CORNER_SIZE,
  },
  cornerEdge: {
    position: 'absolute',
    backgroundColor: colors.scanner.guideCorner,
    borderRadius: CORNER_RADIUS,
  },
});

const cornerPositions: Record<
  CornerPosition,
  {
    container: object;
    horizontal: object;
    vertical: object;
  }
> = {
  topLeft: {
    container: { top: 0, left: 0 },
    horizontal: { top: 0, left: 0, width: CORNER_SIZE, height: CORNER_THICKNESS },
    vertical: { top: 0, left: 0, width: CORNER_THICKNESS, height: CORNER_SIZE },
  },
  topRight: {
    container: { top: 0, right: 0 },
    horizontal: { top: 0, right: 0, width: CORNER_SIZE, height: CORNER_THICKNESS },
    vertical: { top: 0, right: 0, width: CORNER_THICKNESS, height: CORNER_SIZE },
  },
  bottomLeft: {
    container: { bottom: 0, left: 0 },
    horizontal: { bottom: 0, left: 0, width: CORNER_SIZE, height: CORNER_THICKNESS },
    vertical: { bottom: 0, left: 0, width: CORNER_THICKNESS, height: CORNER_SIZE },
  },
  bottomRight: {
    container: { bottom: 0, right: 0 },
    horizontal: { bottom: 0, right: 0, width: CORNER_SIZE, height: CORNER_THICKNESS },
    vertical: { bottom: 0, right: 0, width: CORNER_THICKNESS, height: CORNER_SIZE },
  },
};

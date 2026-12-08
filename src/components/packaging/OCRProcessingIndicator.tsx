/**
 * NutriScan — OCR Processing Indicator
 *
 * Visual overlay displayed during real on-device ML Kit text recognition:
 *  - Displays animated progress indicator
 *  - Communicates offline/on-device privacy guarantee
 *  - Displays current processing step
 */
import React from 'react';
import { View, Text, StyleSheet, ActivityIndicator } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../../theme/colors';
import { fontFamily, fontSize } from '../../theme/typography';
import { spacing, borderRadius } from '../../theme/spacing';

interface OCRProcessingIndicatorProps {
  readonly statusMessage?: string;
}

export function OCRProcessingIndicator({
  statusMessage = 'Recognizing text on packaging...',
}: OCRProcessingIndicatorProps): React.JSX.Element {
  return (
    <View style={styles.overlay} testID="ocr-processing-indicator">
      <View style={styles.card}>
        <ActivityIndicator size="large" color={colors.primary[500]} />
        <Text style={styles.title}>{statusMessage}</Text>
        <View style={styles.badge}>
          <Ionicons name="shield-checkmark-outline" size={14} color={colors.primary[700]} />
          <Text style={styles.badgeText}>On-Device Google ML Kit • Private & Offline</Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 999,
    padding: spacing.xl,
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: borderRadius.xl,
    padding: spacing.xl,
    alignItems: 'center',
    gap: spacing.md,
    maxWidth: 320,
    width: '100%',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 8,
  },
  title: {
    fontFamily: fontFamily.bold,
    fontSize: fontSize.sm,
    color: colors.neutral[900],
    textAlign: 'center',
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.primary[50],
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
    borderRadius: borderRadius.full,
    borderWidth: 1,
    borderColor: colors.primary[200],
  },
  badgeText: {
    fontFamily: fontFamily.medium,
    fontSize: 11,
    color: colors.primary[800],
  },
});

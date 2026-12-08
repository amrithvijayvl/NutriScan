/**
 * NutriScan — Captured Packaging Image Preview
 *
 * Displays captured packaging photo(s) in review mode so users can easily
 * inspect the physical packaging alongside extracted OCR text.
 */
import React, { useState } from 'react';
import {
  View,
  Text,
  Image,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../../theme/colors';
import { fontFamily, fontSize } from '../../theme/typography';
import { spacing, borderRadius } from '../../theme/spacing';
import type { CapturedPackagingPhoto } from '../../services/ocr/types';

interface CapturedImagePreviewProps {
  readonly photos: readonly CapturedPackagingPhoto[];
}

export function CapturedImagePreview({
  photos,
}: CapturedImagePreviewProps): React.JSX.Element | null {
  const [isExpanded, setIsExpanded] = useState(false);

  if (!photos || photos.length === 0) return null;

  return (
    <View style={styles.container} testID="captured-image-preview">
      <TouchableOpacity
        style={styles.header}
        onPress={() => setIsExpanded((prev) => !prev)}
        activeOpacity={0.7}
      >
        <View style={styles.titleRow}>
          <Ionicons name="camera-outline" size={16} color={colors.primary[600]} />
          <Text style={styles.title}>
            Original Packaging Photos ({photos.length})
          </Text>
        </View>
        <Ionicons
          name={isExpanded ? 'chevron-up-outline' : 'chevron-down-outline'}
          size={18}
          color={colors.neutral[500]}
        />
      </TouchableOpacity>

      {isExpanded && (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.gallery}
        >
          {photos.map((item, index) => (
            <View key={item.id} style={styles.imageCard}>
              {item.uri.startsWith('file://') || item.uri.startsWith('http') || item.uri.startsWith('data:') ? (
                <Image
                  source={{ uri: item.uri }}
                  style={[
                    styles.image,
                    { transform: [{ rotate: `${item.rotationDegrees}deg` }] },
                  ]}
                  resizeMode="contain"
                />
              ) : (
                <View style={styles.placeholderBox}>
                  <Ionicons name="image-outline" size={32} color={colors.neutral[400]} />
                  <Text style={styles.placeholderText}>Photo #{index + 1}</Text>
                </View>
              )}
              <View style={styles.captionBadge}>
                <Text style={styles.captionText}>
                  {item.sectionName ?? `Photo ${index + 1}`}
                </Text>
              </View>
            </View>
          ))}
        </ScrollView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#FFFFFF',
    borderRadius: borderRadius.lg,
    borderWidth: 1,
    borderColor: colors.neutral[200],
    overflow: 'hidden',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    backgroundColor: colors.neutral[50],
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  title: {
    fontFamily: fontFamily.semiBold,
    fontSize: fontSize.xs,
    color: colors.neutral[800],
  },
  gallery: {
    padding: spacing.sm,
    gap: spacing.sm,
  },
  imageCard: {
    width: 140,
    height: 140,
    borderRadius: borderRadius.md,
    backgroundColor: colors.neutral[100],
    overflow: 'hidden',
    position: 'relative',
    borderWidth: 1,
    borderColor: colors.neutral[300],
  },
  image: {
    width: '100%',
    height: '100%',
  },
  placeholderBox: {
    width: '100%',
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  placeholderText: {
    fontFamily: fontFamily.medium,
    fontSize: 10,
    color: colors.neutral[500],
  },
  captionBadge: {
    position: 'absolute',
    bottom: 4,
    left: 4,
    right: 4,
    backgroundColor: 'rgba(0, 0, 0, 0.65)',
    paddingHorizontal: 4,
    paddingVertical: 2,
    borderRadius: borderRadius.sm,
  },
  captionText: {
    fontFamily: fontFamily.medium,
    fontSize: 9,
    color: '#FFFFFF',
    textAlign: 'center',
  },
});


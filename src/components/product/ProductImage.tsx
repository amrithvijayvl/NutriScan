/**
 * NutriScan — ProductImage Component
 *
 * Displays the product image from a URL with loading and error states.
 * Falls back to a premium placeholder when no image is available.
 */
import React, { useState } from 'react';
import { View, Image, StyleSheet, ActivityIndicator } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../../theme/colors';
import { borderRadius, elevation } from '../../theme/spacing';

interface ProductImageProps {
  /** URL of the product image, or undefined for placeholder */
  imageUrl?: string;
  /** Size of the image container (default: 180) */
  size?: number;
}

export function ProductImage({
  imageUrl,
  size = 180,
}: ProductImageProps): React.JSX.Element {
  const [loading, setLoading] = useState(Boolean(imageUrl));
  const [error, setError] = useState(false);

  const showPlaceholder = !imageUrl || error;

  return (
    <View
      style={[
        styles.container,
        {
          width: size,
          height: size,
          borderRadius: borderRadius.xl,
        },
      ]}
      accessibilityRole="image"
      accessibilityLabel={showPlaceholder ? 'No product image available' : 'Product image'}
    >
      {!showPlaceholder && (
        <Image
          source={{ uri: imageUrl }}
          style={[styles.image, { width: size, height: size, borderRadius: borderRadius.xl }]}
          resizeMode="contain"
          onLoadStart={() => setLoading(true)}
          onLoadEnd={() => setLoading(false)}
          onError={() => {
            setError(true);
            setLoading(false);
          }}
        />
      )}

      {loading && !error && (
        <View style={styles.loadingOverlay}>
          <ActivityIndicator size="small" color={colors.primary[400]} />
        </View>
      )}

      {showPlaceholder && (
        <View style={[styles.placeholder, { width: size, height: size, borderRadius: borderRadius.xl }]}>
          <View style={styles.placeholderIcon}>
            <Ionicons name="cube-outline" size={48} color={colors.neutral[300]} />
          </View>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    overflow: 'hidden',
    backgroundColor: colors.neutral[50],
    ...elevation.md,
  },
  image: {
    backgroundColor: colors.neutral[0],
  },
  loadingOverlay: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.neutral[50],
  },
  placeholder: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.neutral[100],
  },
  placeholderIcon: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: colors.neutral[0],
    alignItems: 'center',
    justifyContent: 'center',
  },
});

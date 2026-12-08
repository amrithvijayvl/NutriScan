/**
 * NutriScan — ProductHeader Component
 *
 * Top section of the product detail screen displaying the product image,
 * name, brand, quantity, and barcode.
 */
import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { ProductImage } from './ProductImage';
import { colors, semantic } from '../../theme/colors';
import { typography as typo } from '../../theme/typography';
import { spacing } from '../../theme/spacing';
import type { Product } from '../../services/openFoodFacts';

interface ProductHeaderProps {
  product: Product;
}

export function ProductHeader({ product }: ProductHeaderProps): React.JSX.Element {
  return (
    <View style={styles.container}>
      {/* Product Image */}
      <View style={styles.imageContainer}>
        <ProductImage imageUrl={product.imageUrl} size={160} />
      </View>

      {/* Product Info */}
      <View style={styles.infoContainer}>
        <Text
          style={styles.productName}
          numberOfLines={3}
          accessibilityRole="header"
        >
          {product.name ?? 'Unknown Product'}
        </Text>

        {product.brand && (
          <Text style={styles.brand} numberOfLines={1}>
            {product.brand}
          </Text>
        )}

        {product.quantity && (
          <View style={styles.metaRow}>
            <Ionicons name="scale-outline" size={14} color={colors.neutral[400]} />
            <Text style={styles.metaText}>{product.quantity}</Text>
          </View>
        )}

        <View style={styles.metaRow}>
          <Ionicons name="barcode-outline" size={14} color={colors.neutral[400]} />
          <Text style={styles.barcodeText}>{product.barcode}</Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    gap: spacing.lg,
    paddingVertical: spacing.xl,
  },
  imageContainer: {
    alignItems: 'center',
  },
  infoContainer: {
    width: '100%',
    alignItems: 'center',
    gap: spacing.xs,
  },
  productName: {
    ...typo.headingLg,
    color: semantic.textPrimary,
    textAlign: 'center',
    paddingHorizontal: spacing.base,
  },
  brand: {
    ...typo.bodyLg,
    color: semantic.textSecondary,
    textAlign: 'center',
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    marginTop: spacing.xs,
  },
  metaText: {
    ...typo.bodyMd,
    color: semantic.textTertiary,
  },
  barcodeText: {
    fontFamily: 'monospace',
    fontSize: 13,
    color: semantic.textTertiary,
    letterSpacing: 1,
  },
});

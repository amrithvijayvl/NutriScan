/**
 * NutriScan — ProductSkeleton Component
 *
 * Animated skeleton placeholder for the product loading state.
 * Matches the layout of the product detail screen for a smooth
 * transition when data loads.
 */
import React, { useEffect, useRef } from 'react';
import { View, Text, Animated, StyleSheet, Easing } from 'react-native';
import { colors, semantic } from '../../theme/colors';
import { typography as typo } from '../../theme/typography';
import { spacing, borderRadius } from '../../theme/spacing';

export function ProductSkeleton(): React.JSX.Element {
  const pulseAnim = useRef(new Animated.Value(0.3)).current;

  useEffect(() => {
    const animation = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 800,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 0.3,
          duration: 800,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
      ]),
    );
    animation.start();
    return () => animation.stop();
  }, [pulseAnim]);

  const SkeletonBlock = ({
    width,
    height,
    style,
  }: {
    width: number | string;
    height: number;
    style?: object;
  }) => (
    <Animated.View
      style={[
        styles.skeletonBlock,
        { width: width as number, height, opacity: pulseAnim },
        style,
      ]}
    />
  );

  return (
    <View style={styles.container} accessibilityLabel="Loading product information">
      {/* Status text */}
      <Text style={styles.loadingText}>Finding your product…</Text>

      {/* Image placeholder */}
      <View style={styles.imageSection}>
        <SkeletonBlock width={160} height={160} style={styles.imageSkeleton} />
      </View>

      {/* Title placeholders */}
      <View style={styles.titleSection}>
        <SkeletonBlock width="70%" height={24} />
        <SkeletonBlock width="40%" height={16} />
      </View>

      {/* Score badges placeholder */}
      <View style={styles.scoresSection}>
        <SkeletonBlock width={100} height={48} style={styles.scoreSkeleton} />
        <SkeletonBlock width={100} height={48} style={styles.scoreSkeleton} />
        <SkeletonBlock width={100} height={48} style={styles.scoreSkeleton} />
      </View>

      {/* Nutrition card placeholder */}
      <View style={styles.cardSection}>
        <SkeletonBlock width="100%" height={200} style={styles.cardSkeleton} />
      </View>

      {/* Ingredients placeholder */}
      <View style={styles.cardSection}>
        <SkeletonBlock width="100%" height={52} style={styles.cardSkeleton} />
      </View>

      {/* Allergens placeholder */}
      <View style={styles.cardSection}>
        <SkeletonBlock width="100%" height={80} style={styles.cardSkeleton} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingTop: spacing['2xl'],
    gap: spacing.lg,
  },
  loadingText: {
    ...typo.bodyLg,
    color: semantic.textSecondary,
    textAlign: 'center',
    marginBottom: spacing.sm,
  },
  imageSection: {
    alignItems: 'center',
  },
  imageSkeleton: {
    borderRadius: borderRadius.xl,
  },
  titleSection: {
    alignItems: 'center',
    gap: spacing.sm,
  },
  scoresSection: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: spacing.sm,
  },
  scoreSkeleton: {
    borderRadius: borderRadius.md,
  },
  cardSection: {
    width: '100%',
  },
  cardSkeleton: {
    borderRadius: borderRadius.lg,
  },
  skeletonBlock: {
    backgroundColor: colors.neutral[150],
    borderRadius: borderRadius.sm,
  },
});

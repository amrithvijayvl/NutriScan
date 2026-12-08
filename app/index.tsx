/** Scanner-first NutriScan home screen. */
import React, { useCallback, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';

import { LiveBarcodeScanner } from '../src/components/scanner/LiveBarcodeScanner';
import {
  loadRecentSearches,
  RECENT_SEARCH_LIMIT,
  type RecentSearch,
} from '../src/features/recentSearches/recentSearches';
import {
  loadRecentComparisons,
  type RecentComparison,
} from '../src/features/recentSearches/recentComparisons';
import { useComparison } from '../src/features/comparison/context/ComparisonContext';
import { colors, semantic } from '../src/theme/colors';
import { borderRadius, spacing } from '../src/theme/spacing';
import { typography as typo } from '../src/theme/typography';

function formatLastScanned(timestamp: string): string {
  const date = new Date(timestamp);
  if (Number.isNaN(date.getTime())) return 'Scanned recently';
  return `Scanned ${date.toLocaleDateString([], { month: 'short', day: 'numeric' })} at ${date.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}`;
}

function RecentSearchRow({ entry }: { entry: RecentSearch }): React.JSX.Element {
  const { product, evaluation } = entry;
  const score = evaluation.generalScore;
  const band = evaluation.scoreBand;

  return (
    <Pressable
      onPress={() =>
        router.push({ pathname: '/product', params: { barcode: entry.barcode, recent: '1' } })
      }
      style={({ pressed }) => [styles.recentRow, pressed && styles.rowPressed]}
      accessibilityRole="button"
      accessibilityLabel={`Open ${product.name ?? 'product'} evaluation`}
    >
      <View style={styles.thumbnail}>
        {product.imageUrl ? (
          <Image source={{ uri: product.imageUrl }} style={styles.thumbnailImage} resizeMode="contain" />
        ) : (
          <Ionicons name="cube-outline" size={24} color={colors.neutral[400]} />
        )}
      </View>
      <View style={styles.productDetails}>
        <Text style={styles.productName} numberOfLines={1}>
          {product.name ?? 'Unnamed product'}
        </Text>
        <Text style={styles.brand} numberOfLines={1}>
          {product.brand ?? 'Brand unavailable'}
        </Text>
        <Text style={styles.scannedAt}>{formatLastScanned(entry.lastScannedAt)}</Text>
      </View>
      <View style={styles.scoreColumn}>
        <Text style={[styles.score, { color: band?.colorHex ?? colors.neutral[500] }]}>
          {score === null ? '—' : Math.round(score)}
        </Text>
        <Text style={styles.scoreCaption}>/100</Text>
        <Text style={[styles.band, { color: band?.colorHex ?? colors.neutral[500] }]} numberOfLines={2}>
          {band?.label ?? 'Unavailable'}
        </Text>
      </View>
    </Pressable>
  );
}

function RecentComparisonRow({ entry }: { entry: RecentComparison }): React.JSX.Element {
  const { restoreSession } = useComparison();
  const names = entry.items.map((item) => item.product.name ?? 'Unnamed product');

  return (
    <Pressable
      onPress={() => {
        restoreSession(
          entry.items.map((item) => item.product),
          entry.profile,
        );
        router.push('/compare-results');
      }}
      style={({ pressed }) => [styles.recentRow, pressed && styles.rowPressed]}
      accessibilityRole="button"
      accessibilityLabel={`Open comparison of ${names.join(', ')}`}
      testID="recent-comparison-row"
    >
      <View style={styles.thumbnail}>
        <Ionicons name="git-compare-outline" size={24} color={colors.primary[600]} />
      </View>
      <View style={styles.productDetails}>
        <Text style={styles.productName} numberOfLines={1}>
          {names.join(' vs ')}
        </Text>
        <Text style={styles.brand} numberOfLines={1}>
          {entry.items.length} products compared
        </Text>
        <Text style={styles.scannedAt}>
          {formatLastScanned(entry.lastComparedAt).replace('Scanned', 'Compared')}
        </Text>
      </View>
      <View style={styles.scoreColumn}>
        {entry.items.map((item) => (
          <Text
            key={item.product.barcode}
            style={[styles.comparisonScore, { color: item.bandColorHex ?? colors.neutral[500] }]}
          >
            {item.score === null ? '—' : Math.round(item.score)}
          </Text>
        ))}
      </View>
    </Pressable>
  );
}

export default function HomeScreen(): React.JSX.Element {
  const insets = useSafeAreaInsets();
  const { clearSession } = useComparison();
  const [recentSearches, setRecentSearches] = useState<readonly RecentSearch[]>([]);
  const [recentComparisons, setRecentComparisons] = useState<readonly RecentComparison[]>([]);
  const [loadingRecents, setLoadingRecents] = useState(true);

  const refreshRecentSearches = useCallback(async () => {
    setLoadingRecents(true);
    const [entries, comparisons] = await Promise.all([
      loadRecentSearches(),
      loadRecentComparisons(),
    ]);
    setRecentSearches(entries);
    setRecentComparisons(comparisons);
    setLoadingRecents(false);
  }, []);

  // Single scans and comparisons share one history list, newest first.
  const history = useMemo(() => {
    const items = [
      ...recentSearches.map((entry) => ({
        kind: 'single' as const,
        key: `single-${entry.barcode}`,
        at: Date.parse(entry.lastScannedAt) || 0,
        entry,
      })),
      ...recentComparisons.map((entry) => ({
        kind: 'comparison' as const,
        key: `comparison-${entry.id}`,
        at: Date.parse(entry.lastComparedAt) || 0,
        entry,
      })),
    ];
    return items.sort((a, b) => b.at - a.at).slice(0, RECENT_SEARCH_LIMIT);
  }, [recentSearches, recentComparisons]);

  useFocusEffect(
    useCallback(() => {
      void refreshRecentSearches();
    }, [refreshRecentSearches]),
  );

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={[
        styles.content,
        {
          paddingTop: insets.top + spacing.base,
          paddingBottom: Math.max(insets.bottom, spacing['2xl']),
        },
      ]}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.header}>
        <View style={styles.branding}>
          <View style={styles.logo}>
            <Ionicons name="leaf" size={22} color={colors.primary[600]} />
          </View>
          <View>
            <Text style={styles.wordmark}>NutriScan</Text>
            <Text style={styles.tagline}>Scan food. See the facts.</Text>
          </View>
        </View>
        <Pressable
          onPress={() => {
            clearSession();
            router.push('/compare');
          }}
          style={styles.compareButton}
          accessibilityRole="button"
          accessibilityLabel="Compare products"
        >
          <Ionicons name="git-compare-outline" size={21} color={colors.neutral[700]} />
        </Pressable>
      </View>

      <View style={styles.scannerSection}>
        <View style={styles.sectionHeading}>
          <View>
            <Text style={styles.sectionTitle}>Barcode Scanner</Text>
            <Text style={styles.sectionSubtitle}>Place a barcode inside the frame to scan.</Text>
          </View>
          <Ionicons name="scan-outline" size={22} color={colors.primary[600]} />
        </View>
        <View style={styles.cameraFrame}>
          <LiveBarcodeScanner onManualEntry={() => router.push('/manual-entry')} />
        </View>
      </View>

      <View style={styles.recentSection}>
        <Text style={styles.sectionTitle}>Recent Searches</Text>
        {loadingRecents ? (
          <View style={styles.emptyState}>
            <ActivityIndicator size="small" color={colors.primary[500]} />
          </View>
        ) : history.length === 0 ? (
          <View style={styles.emptyState}>
            <View style={styles.emptyIcon}>
              <Ionicons name="time-outline" size={25} color={colors.neutral[400]} />
            </View>
            <Text style={styles.emptyTitle}>No recent searches</Text>
            <Text style={styles.emptyText}>Scanned products will appear here for quick access.</Text>
          </View>
        ) : (
          <View style={styles.recentList}>
            {history.map((item) =>
              item.kind === 'single' ? (
                <RecentSearchRow key={item.key} entry={item.entry} />
              ) : (
                <RecentComparisonRow key={item.key} entry={item.entry} />
              ),
            )}
          </View>
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: semantic.background },
  content: { paddingHorizontal: spacing.base },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: spacing.lg },
  branding: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  logo: { width: 38, height: 38, borderRadius: 12, backgroundColor: colors.primary[50], alignItems: 'center', justifyContent: 'center' },
  wordmark: { ...typo.headingMd, color: semantic.textPrimary },
  tagline: { ...typo.bodySm, color: semantic.textSecondary },
  compareButton: { width: 42, height: 42, borderRadius: 21, backgroundColor: colors.neutral[100], alignItems: 'center', justifyContent: 'center' },
  scannerSection: { marginBottom: spacing['2xl'] },
  sectionHeading: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: spacing.md },
  sectionTitle: { ...typo.headingMd, color: semantic.textPrimary },
  sectionSubtitle: { ...typo.bodySm, color: semantic.textSecondary, marginTop: 2 },
  cameraFrame: { height: 284, borderRadius: borderRadius.lg, overflow: 'hidden', backgroundColor: colors.neutral[900], borderWidth: 1, borderColor: colors.neutral[200] },
  recentSection: { paddingBottom: spacing.lg },
  recentList: { marginTop: spacing.md, borderTopWidth: 1, borderTopColor: colors.neutral[150] },
  recentRow: { minHeight: 84, flexDirection: 'row', alignItems: 'center', paddingVertical: spacing.md, borderBottomWidth: 1, borderBottomColor: colors.neutral[150], gap: spacing.md },
  rowPressed: { opacity: 0.65 },
  thumbnail: { width: 56, height: 56, borderRadius: borderRadius.md, backgroundColor: colors.neutral[100], alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  thumbnailImage: { width: '100%', height: '100%', backgroundColor: colors.neutral[0] },
  productDetails: { flex: 1, minWidth: 0 },
  productName: { ...typo.labelMd, color: semantic.textPrimary },
  brand: { ...typo.bodySm, color: semantic.textSecondary, marginTop: 2 },
  scannedAt: { ...typo.bodySm, color: semantic.textTertiary, marginTop: spacing.xs },
  scoreColumn: { width: 88, alignItems: 'flex-end' },
  score: { ...typo.headingMd },
  comparisonScore: { ...typo.labelMd, fontFamily: 'Inter_700Bold' },
  scoreCaption: { ...typo.bodySm, color: semantic.textTertiary, marginTop: -3 },
  band: { ...typo.bodySm, fontFamily: 'Inter_600SemiBold', textAlign: 'right', marginTop: 2 },
  emptyState: { alignItems: 'center', justifyContent: 'center', minHeight: 156, paddingHorizontal: spacing['2xl'], marginTop: spacing.md, backgroundColor: colors.neutral[50], borderRadius: borderRadius.lg, borderWidth: 1, borderColor: colors.neutral[150] },
  emptyIcon: { width: 46, height: 46, borderRadius: 23, backgroundColor: colors.neutral[100], alignItems: 'center', justifyContent: 'center', marginBottom: spacing.sm },
  emptyTitle: { ...typo.labelLg, color: semantic.textPrimary },
  emptyText: { ...typo.bodySm, color: semantic.textSecondary, textAlign: 'center', marginTop: spacing.xs },
});

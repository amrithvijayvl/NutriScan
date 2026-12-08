/**
 * NutriScan Design System — Typography
 *
 * Uses Inter font family for a modern, readable, premium feel.
 * All text styles are pre-composed for consistent usage.
 */
import { TextStyle } from 'react-native';

export const fontFamily = {
  regular: 'Inter_400Regular',
  medium: 'Inter_500Medium',
  semiBold: 'Inter_600SemiBold',
  bold: 'Inter_700Bold',
} as const;

export const fontSize = {
  xs: 12,
  sm: 14,
  base: 16,
  md: 18,
  lg: 20,
  xl: 24,
  '2xl': 28,
  '3xl': 32,
} as const;

export const lineHeight = {
  xs: 16,
  sm: 20,
  base: 24,
  md: 28,
  lg: 28,
  xl: 32,
  '2xl': 36,
  '3xl': 40,
} as const;

/**
 * Pre-composed text styles.
 * Usage: `style={typography.headingLg}`
 */
export const typography: Record<string, TextStyle> = {
  // ── Display / Hero ─────────────────────────────────────────────
  displayLg: {
    fontFamily: fontFamily.bold,
    fontSize: fontSize['3xl'],
    lineHeight: lineHeight['3xl'],
    letterSpacing: -0.5,
  },
  displayMd: {
    fontFamily: fontFamily.bold,
    fontSize: fontSize['2xl'],
    lineHeight: lineHeight['2xl'],
    letterSpacing: -0.3,
  },

  // ── Headings ───────────────────────────────────────────────────
  headingLg: {
    fontFamily: fontFamily.semiBold,
    fontSize: fontSize.xl,
    lineHeight: lineHeight.xl,
    letterSpacing: -0.2,
  },
  headingMd: {
    fontFamily: fontFamily.semiBold,
    fontSize: fontSize.md,
    lineHeight: lineHeight.md,
  },
  headingSm: {
    fontFamily: fontFamily.semiBold,
    fontSize: fontSize.base,
    lineHeight: lineHeight.base,
  },

  // ── Body ───────────────────────────────────────────────────────
  bodyLg: {
    fontFamily: fontFamily.regular,
    fontSize: fontSize.base,
    lineHeight: lineHeight.base,
  },
  bodyMd: {
    fontFamily: fontFamily.regular,
    fontSize: fontSize.sm,
    lineHeight: lineHeight.sm,
  },
  bodySm: {
    fontFamily: fontFamily.regular,
    fontSize: fontSize.xs,
    lineHeight: lineHeight.xs,
  },

  // ── Labels / UI ────────────────────────────────────────────────
  labelLg: {
    fontFamily: fontFamily.medium,
    fontSize: fontSize.base,
    lineHeight: lineHeight.base,
  },
  labelMd: {
    fontFamily: fontFamily.medium,
    fontSize: fontSize.sm,
    lineHeight: lineHeight.sm,
  },
  labelSm: {
    fontFamily: fontFamily.medium,
    fontSize: fontSize.xs,
    lineHeight: lineHeight.xs,
  },

  // ── Mono (barcode display) ─────────────────────────────────────
  mono: {
    fontFamily: 'monospace',
    fontSize: fontSize.lg,
    lineHeight: lineHeight.lg,
    letterSpacing: 2,
  },
} as const;

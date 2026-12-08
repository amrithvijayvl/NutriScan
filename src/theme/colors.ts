/**
 * NutriScan Design System — Color Tokens
 *
 * Calm, modern food-tech palette built around teal-green tones
 * that communicate health, clarity, and trust.
 *
 * All colors are defined as semantic tokens to support future dark mode
 * without requiring changes to component code.
 */

export const colors = {
  // ── Primary Brand ──────────────────────────────────────────────
  primary: {
    50: '#F0FDFA',
    100: '#CCFBF1',
    200: '#99F6E4',
    300: '#5EEAD4',
    400: '#2DD4BF',
    500: '#14B8A6', // Main primary
    600: '#0D9488', // Primary pressed/active
    700: '#0F766E',
    800: '#115E59',
    900: '#134E4A',
  },

  // ── Neutral / Surface ──────────────────────────────────────────
  neutral: {
    0: '#FFFFFF',
    50: '#FAFBFC',
    100: '#F4F5F7',
    150: '#ECEEF1',
    200: '#E2E5E9',
    300: '#C8CDD5',
    400: '#9BA3AF',
    500: '#6E7787',
    600: '#4E5562',
    700: '#363C47',
    800: '#252930',
    900: '#1A1D23',
    950: '#0F1115',
  },

  // ── Semantic ───────────────────────────────────────────────────
  success: {
    light: '#DCFCE7',
    main: '#22C55E',
    dark: '#16A34A',
  },

  error: {
    light: '#FEE2E2',
    main: '#EF4444',
    dark: '#DC2626',
  },

  warning: {
    light: '#FEF3C7',
    main: '#F59E0B',
    dark: '#D97706',
  },

  info: {
    light: '#DBEAFE',
    main: '#3B82F6',
    dark: '#2563EB',
  },

  // ── Scanner ────────────────────────────────────────────────────
  scanner: {
    overlay: 'rgba(0, 0, 0, 0.55)',
    guideStroke: '#14B8A6',
    guideCorner: '#FFFFFF',
    statusText: 'rgba(255, 255, 255, 0.9)',
  },
} as const;

/**
 * Semantic aliases for light mode.
 * Future dark mode would swap these mappings.
 */
export const semantic = {
  background: colors.neutral[0],
  surface: colors.neutral[50],
  surfaceRaised: colors.neutral[0],
  border: colors.neutral[200],
  borderSubtle: colors.neutral[150],

  textPrimary: colors.neutral[900],
  textSecondary: colors.neutral[600],
  textTertiary: colors.neutral[400],
  textInverse: colors.neutral[0],

  brandPrimary: colors.primary[500],
  brandPrimaryHover: colors.primary[600],
  brandPrimarySubtle: colors.primary[50],
} as const;

export type SemanticColors = typeof semantic;

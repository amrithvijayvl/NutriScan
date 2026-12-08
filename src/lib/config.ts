/**
 * NutriScan — Client Configuration
 *
 * ⚠️ SECURITY WARNING ⚠️
 * ─────────────────────────────────────────────────────────────────
 * All values defined here are bundled into the client application
 * binary. They are NOT secret and can be extracted by anyone with
 * access to the app package.
 *
 * NEVER place the following here:
 *   • Private API keys or tokens
 *   • Database credentials
 *   • Signing secrets or encryption keys
 *   • Backend administrative credentials
 *
 * For future API integration (Stage 2+):
 *   • API calls requiring credentials should be proxied through
 *     a backend server that holds the secrets.
 *   • Use EAS Secrets for build-time server-side credentials.
 *   • EXPO_PUBLIC_* env vars are client-visible, NOT secret.
 * ─────────────────────────────────────────────────────────────────
 */

type Environment = 'development' | 'staging' | 'production';

function getEnvironment(): Environment {
  if (__DEV__) {
    return 'development';
  }
  // Future: use EXPO_PUBLIC_APP_ENV for staging vs production
  const envOverride = process.env.EXPO_PUBLIC_APP_ENV;
  if (envOverride === 'staging') {
    return 'staging';
  }
  return 'production';
}

export const config = {
  /** Current runtime environment */
  environment: getEnvironment(),

  /** Whether the app is running in development mode */
  isDev: __DEV__,

  /**
   * Open Food Facts API base URL (public, no key required).
   * This is a public API — no authentication needed.
   */
  apiBaseUrl:
    process.env.EXPO_PUBLIC_API_BASE_URL ?? 'https://world.openfoodfacts.org',

  /** API request timeout in milliseconds */
  apiTimeoutMs: 10_000,
} as const;

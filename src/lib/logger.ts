/**
 * NutriScan — Safe Logging Utility
 *
 * Development-only logger that is stripped in production builds.
 *
 * Security policy:
 *   • Logs are ONLY emitted when __DEV__ is true.
 *   • NEVER log passwords, tokens, API keys, or camera frames.
 *   • Barcode values may be logged in development for debugging,
 *     but MUST NOT be logged in production.
 *   • Avoid logging full request/response payloads.
 */

type LogContext = Record<string, unknown>;

function formatMessage(level: string, message: string, context?: LogContext): string {
  const timestamp = new Date().toISOString().slice(11, 23);
  const contextStr = context ? ` ${JSON.stringify(context)}` : '';
  return `[${timestamp}] [${level}] ${message}${contextStr}`;
}

export const logger = {
  debug(message: string, context?: LogContext): void {
    if (__DEV__) {
      // eslint-disable-next-line no-console
      console.log(formatMessage('DEBUG', message), context ?? '');
    }
  },

  info(message: string, context?: LogContext): void {
    if (__DEV__) {
      // eslint-disable-next-line no-console
      console.info(formatMessage('INFO', message), context ?? '');
    }
  },

  warn(message: string, context?: LogContext): void {
    if (__DEV__) {
      // eslint-disable-next-line no-console
      console.warn(formatMessage('WARN', message), context ?? '');
    }
  },

  error(message: string, context?: LogContext): void {
    if (__DEV__) {
      // eslint-disable-next-line no-console
      console.error(formatMessage('ERROR', message), context ?? '');
    }
  },
};

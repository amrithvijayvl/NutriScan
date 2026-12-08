/**
 * NutriScan — Navigation helpers
 *
 * Home is the root of the stack and hosts the live scanner. Returning to it
 * must POP the stack back to the existing Home screen. Using
 * `router.replace('/')` only swaps the top screen, which left an extra Home
 * screen behind on every scan (10 scans => 10 presses of Back to exit).
 */
import { router } from 'expo-router';

export function goHome(): void {
  router.dismissTo('/');
}

/**
 * NutriScan — Platform Utilities
 */
import { Platform } from 'react-native';

/** Whether the app is running on iOS */
export const isIOS = Platform.OS === 'ios';

/** Whether the app is running on Android */
export const isAndroid = Platform.OS === 'android';

/** Whether the app is running on Web (not the target, but handled) */
export const isWeb = Platform.OS === 'web';

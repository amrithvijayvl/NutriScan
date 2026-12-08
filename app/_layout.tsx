/**
 * NutriScan — Root Layout
 *
 * Configures the navigation stack, loads custom fonts,
 * and provides the safe-area context for the entire app.
 */
import React, { useEffect } from 'react';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import {
  useFonts,
  Inter_400Regular,
  Inter_500Medium,
  Inter_600SemiBold,
  Inter_700Bold,
} from '@expo-google-fonts/inter';
import * as SplashScreen from 'expo-splash-screen';
import { semantic } from '../src/theme/colors';
import { ComparisonProvider } from '../src/features/comparison/context/ComparisonContext';

// Keep splash visible while fonts load
SplashScreen.preventAutoHideAsync();

export default function RootLayout(): React.JSX.Element | null {
  const [fontsLoaded] = useFonts({
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
    Inter_700Bold,
  });

  useEffect(() => {
    if (fontsLoaded) {
      SplashScreen.hideAsync();
    }
  }, [fontsLoaded]);

  if (!fontsLoaded) {
    return null;
  }

  return (
    <SafeAreaProvider>
      <ComparisonProvider>
        <StatusBar style="dark" />
        <Stack
          screenOptions={{
            headerShown: false,
            contentStyle: { backgroundColor: semantic.background },
            animation: 'slide_from_right',
          }}
        >
          <Stack.Screen name="index" />
          <Stack.Screen name="scanner" options={{ animation: 'slide_from_bottom', gestureEnabled: true }} />
          <Stack.Screen name="manual-entry" />
          <Stack.Screen name="barcode-result" />
          <Stack.Screen name="product" />
          <Stack.Screen name="compare" />
          <Stack.Screen name="compare-results" />
          <Stack.Screen name="package-scanner" />
          <Stack.Screen name="manual-product-entry" />
        </Stack>
      </ComparisonProvider>
    </SafeAreaProvider>
  );
}

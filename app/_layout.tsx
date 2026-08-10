import { Stack, usePathname, useRouter } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { ReactElement, useEffect } from 'react';
import 'react-native-reanimated';
import { ActivityIndicator, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { FinanceProvider, useFinance } from '@/src/context/FinanceContext';
import { useAppColors } from '@/src/ui/theme';

export {
  // Catch any errors thrown by the Layout component.
  ErrorBoundary,
} from 'expo-router';

export const unstable_settings = {
  initialRouteName: '(tabs)',
};

SplashScreen.preventAutoHideAsync();

export default function RootLayout(): ReactElement {
  useEffect(() => {
    SplashScreen.hideAsync();
  }, []);

  return (
    <SafeAreaProvider>
      <FinanceProvider>
        <RootLayoutNav />
      </FinanceProvider>
    </SafeAreaProvider>
  );
}

function RootLayoutNav(): ReactElement {
  const colors = useAppColors();
  const pathname = usePathname();
  const router = useRouter();
  const { isLoading, hasCompletedOnboarding } = useFinance();

  useEffect(() => {
    if (isLoading) {
      return;
    }
    if (!hasCompletedOnboarding && pathname !== '/onboarding') {
      router.replace('/onboarding');
    } else if (hasCompletedOnboarding && pathname === '/onboarding') {
      router.replace('/(tabs)');
    }
  }, [hasCompletedOnboarding, isLoading, pathname, router]);

  if (isLoading) {
    return (
      <View style={{ alignItems: 'center', backgroundColor: colors.background, flex: 1, justifyContent: 'center' }}>
        <ActivityIndicator color={colors.primary} />
      </View>
    );
  }

  return (
    <Stack
      screenOptions={{
        headerStyle: { backgroundColor: colors.background },
        headerTintColor: colors.ink,
        headerShadowVisible: false,
        headerTitleStyle: { fontWeight: '700' },
        contentStyle: { backgroundColor: colors.background },
      }}>
      <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      <Stack.Screen name="onboarding" options={{ headerShown: false }} />
      <Stack.Screen name="add-transaction" options={{ title: 'Nuevo movimiento', presentation: 'modal' }} />
      <Stack.Screen name="transaction/[id]" options={{ title: 'Movimiento' }} />
      <Stack.Screen name="accounts" options={{ title: 'Cuentas' }} />
      <Stack.Screen name="categories" options={{ title: 'Categorías' }} />
      <Stack.Screen name="recurring" options={{ title: 'Gastos recurrentes' }} />
      <Stack.Screen name="backup" options={{ title: 'Copias y exportación' }} />
    </Stack>
  );
}

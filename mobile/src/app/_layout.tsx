import '../global.css';

import { Amiri_400Regular } from '@expo-google-fonts/amiri/400Regular';
import { PlayfairDisplay_700Bold } from '@expo-google-fonts/playfair-display/700Bold';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';

import { colors } from '@/lib/brand';
import { AuthProvider } from '@/lib/auth';
import { I18nProvider } from '@/lib/i18n';
import { PlayerProvider } from '@/lib/player';

// Signed media URLs expire, so cached lists are refreshed after a few minutes.
const client = new QueryClient({ defaultOptions: { queries: { staleTime: 5 * 60_000, retry: 1 } } });

export default function RootLayout() {
  // Headings and the Arabic reminder use these; until they load, the system font stands in.
  useFonts({ Amiri_400Regular, PlayfairDisplay_700Bold });
  return (
    <QueryClientProvider client={client}>
      <I18nProvider>
        <AuthProvider>
          <PlayerProvider>
          <StatusBar style="light" />
          <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.ink } }} />
          </PlayerProvider>
        </AuthProvider>
      </I18nProvider>
    </QueryClientProvider>
  );
}

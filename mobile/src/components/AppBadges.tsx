/** Website only: buttons to get the phone app from Google Play and the App Store. */
import { Ionicons } from '@expo/vector-icons';
import { Linking, Platform, Pressable, Text, View } from 'react-native';

import { T } from './ui';
import { colors } from '@/lib/brand';
import { useI18n } from '@/lib/i18n';

// Both addresses exist only once the app is published (Play: package com.duruus.maxamednur; Apple: the id Apple
// gives). Set EXPO_PUBLIC_PLAY_STORE_URL and EXPO_PUBLIC_APP_STORE_URL then; until then each says "coming soon".
const PLAY = process.env.EXPO_PUBLIC_PLAY_STORE_URL?.trim() ?? '';
const APPLE = process.env.EXPO_PUBLIC_APP_STORE_URL?.trim() ?? '';

function Store({ icon, name, url }: { icon: 'logo-google-playstore' | 'logo-apple'; name: string; url: string }) {
  const { t, row } = useI18n();
  return (
    <Pressable accessibilityRole="link" disabled={!url} onPress={() => url && Linking.openURL(url)}
      className="items-center gap-2 rounded-2xl border border-accent bg-ink px-4 py-3 active:opacity-80"
      style={{ flexDirection: row, opacity: url ? 1 : 0.6 }}>
      <Ionicons name={icon} size={22} color={colors.white} />
      <Text className="font-semibold text-white">{url ? name : `${name} · ${t.soon}`}</Text>
    </Pressable>
  );
}

export function AppBadges() {
  const { t, row } = useI18n();
  if (Platform.OS !== 'web') return null;
  return (
    <View className="items-center gap-3 rounded-3xl border border-line bg-card/40 p-4">
      <T className="font-bold text-accent">{t.getApp}</T>
      <View className="flex-wrap justify-center gap-3" style={{ flexDirection: row }}>
        <Store icon="logo-google-playstore" name="Google Play" url={PLAY} />
        <Store icon="logo-apple" name="App Store" url={APPLE} />
      </View>
    </View>
  );
}

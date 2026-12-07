import { Ionicons } from '@expo/vector-icons';
import { router, type Href } from 'expo-router';
import { Pressable, Text, View } from 'react-native';

import { T, colors } from '@/components/ui';
import { useI18n } from '@/lib/i18n';

/** A section title with an optional "see all" link. */
export function Heading({ title, to }: { title: string; to?: Href }) {
  const { t, row, rtl } = useI18n();
  return (
    <View className="mt-5 items-center justify-between" style={{ flexDirection: row }}>
      <T className="text-base font-extrabold text-white">{title}</T>
      {to ? (
        <Pressable accessibilityRole="link" hitSlop={8} onPress={() => router.push(to)} className="items-center" style={{ flexDirection: row }}>
          <Text className="text-xs font-bold text-muted">{t.browseAll}</Text>
          <Ionicons name={rtl ? 'chevron-back' : 'chevron-forward'} size={14} color={colors.muted} />
        </Pressable>
      ) : null}
    </View>
  );
}

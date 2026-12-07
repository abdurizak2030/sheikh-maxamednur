import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { Pressable, Text } from 'react-native';

import { colors } from '@/components/ui';
import { useI18n } from '@/lib/i18n';
import { useActions, useFavorites } from '@/lib/user';

/** Saves or unsaves a subject or book; asks to sign in first. */
export function SaveButton({ type, id }: { type: 'fanni' | 'kitaab'; id: string }) {
  const { t, row } = useI18n();
  const actions = useActions();
  const on = !!useFavorites().data?.some((f) => f.content_type === type && f.content_id === id);
  return (
    <Pressable accessibilityRole="button" accessibilityState={{ selected: on }}
      onPress={() => (actions.signedIn ? actions.setFavorite(type, id, !on).catch(() => {}) : router.push('/login'))}
      className={`items-center gap-2 self-start rounded-full border px-4 py-2 active:opacity-80 ${on ? 'border-accent bg-accent/20' : 'border-line bg-white/5'}`}
      style={{ flexDirection: row }}>
      <Ionicons name={on ? 'bookmark' : 'bookmark-outline'} size={16} color={on ? colors.accent : colors.white} />
      <Text className="text-sm font-bold text-white">{on ? t.saved : t.save}</Text>
    </Pressable>
  );
}

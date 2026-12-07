import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { router, type Href } from 'expo-router';
import { Pressable, Share, Text, View } from 'react-native';

import { Group, Item } from '@/components/layout';
import { Button, Screen, Star, T, colors, type IconName } from '@/components/ui';
import { auth, useAuth } from '@/lib/auth';
import { useAvatar } from '@/lib/avatar';
import { useDownloads } from '@/lib/downloads';
import { useI18n } from '@/lib/i18n';
import { useFavorites, useHistory, useProfile } from '@/lib/user';

const LANGUAGE_NAMES = { ar: 'العربية', so: 'Soomaali', en: 'English' };

export default function ProfileScreen() {
  const { t, lang, row } = useI18n();
  const { session, staff } = useAuth();
  const profile = useProfile().data;
  const avatar = useAvatar(session?.user.id);
  const favorites = useFavorites().data;
  const history = useHistory().data;
  const downloads = useDownloads().saved;

  const name = profile?.full_name || session?.user.user_metadata?.full_name || session?.user.email?.split('@')[0] || t.guestName;
  const role = profile?.role;
  const roleLabel = !session ? t.guestName
    : role === 'super' ? t.superAdmin : role === 'scholar_admin' ? t.scholarAdmin : role === 'content_editor' ? t.editor : t.member;
  const isStaff = staff || role === 'super' || role === 'scholar_admin' || role === 'content_editor';
  const count = (n: number | undefined) => (session ? n ?? '…' : 0);

  const stats: [IconName, number | string, string, Href][] = [
    ['heart', count(favorites?.length), t.favorites, '/saved/favorites'],
    ['download', Object.keys(downloads).length, t.downloads, '/downloads'],
    ['time', count(history?.length), t.recentlyPlayed, '/saved/history'],
  ];

  return (
    <Screen narrow>
      <View className="mt-2 items-center gap-3 overflow-hidden rounded-3xl bg-card p-4" style={{ flexDirection: row }}>
        <Star size={90} top={-20} left="40%" />
        <Pressable accessibilityRole="button" accessibilityLabel={t.changePhoto} onPress={() => router.push('/edit-profile')}
          className="h-20 w-20 items-center justify-center overflow-hidden rounded-full border-2 border-accent bg-ink">
          {avatar ? <Image source={{ uri: avatar }} style={{ width: '100%', height: '100%' }} contentFit="cover" />
            : <Text className="text-3xl font-bold text-accent">{name.slice(0, 1).toUpperCase()}</Text>}
        </Pressable>
        <View className="flex-1 gap-1">
          <T className="text-xl font-bold text-white" numberOfLines={1}>{name}</T>
          {session ? <T className="text-xs text-muted" numberOfLines={1}>{session.user.email ?? ''}</T> : null}
          <View style={{ flexDirection: row }}>
            <View className="rounded-full border border-accent px-3 py-1">
              <Text className="text-xs font-bold text-accent">{roleLabel}</Text>
            </View>
          </View>
        </View>
        <Pressable accessibilityRole="button" accessibilityLabel={t.editProfile}
          onPress={() => router.push(session ? '/edit-profile' : '/login')}
          className="h-11 w-11 items-center justify-center rounded-full border border-muted">
          <Ionicons name={session ? 'create-outline' : 'log-in-outline'} size={20} color={colors.white} />
        </Pressable>
      </View>

      <View style={{ flexDirection: row, flexWrap: 'wrap', gap: 12 }}>
        {stats.map(([icon, value, label, to]) => (
          <Pressable key={label} accessibilityRole="button" accessibilityLabel={`${label}: ${value}`} onPress={() => router.push(to)}
            className="gap-1 rounded-3xl border border-line bg-card/60 p-4 active:opacity-80" style={{ flexBasis: '45%', flexGrow: 1 }}>
            <View style={{ flexDirection: row }}><Ionicons name={icon} size={22} color={colors.accent} /></View>
            <T className="text-3xl font-bold text-white">{String(value)}</T>
            <T className="text-xs text-muted">{label}</T>
          </Pressable>
        ))}
      </View>

      <Group title={t.mySaved}>
        <Item icon="heart-outline" label={t.favorites} onPress={() => router.push('/saved/favorites')} />
        <Item icon="download-outline" label={t.downloads} onPress={() => router.push('/downloads')} />
        <Item icon="time-outline" label={t.recentlyPlayed} onPress={() => router.push('/saved/history')} />
      </Group>

      <Group title={t.preferences}>
        <Item icon="notifications-outline" label={t.notifications} onPress={() => router.push('/notifications')} />
        <Item icon="globe-outline" label={t.language} value={LANGUAGE_NAMES[lang]} onPress={() => router.push('/language')} />
        <Item icon="moon-outline" label={t.appearance} value={t.dark} onPress={() => router.push('/appearance')} />
        <Item icon="settings-outline" label={t.settings} onPress={() => router.push('/settings')} />
      </Group>

      <Group title={t.help}>
        <Item icon="help-buoy-outline" label={t.helpSupport} onPress={() => router.push('/reports')} />
        <Item icon="information-circle-outline" label={t.about} onPress={() => router.push('/about')} />
        <Item icon="share-social-outline" label={t.shareApp}
          onPress={() => { Share.share({ message: `SH MAXAMEDNUR · تطبيق الشيخ محمد نور إبراهيم` }).catch(() => {}); }} />
        {isStaff ? <Item icon="shield-checkmark-outline" label={t.admin} onPress={() => router.push('/admin')} /> : null}
      </Group>

      {session ? (
        <Button quiet icon="log-out-outline" label={t.signOut} onPress={() => auth.signOut()} />
      ) : (
        <Button icon="log-in" label={`${t.signIn} / ${t.register}`} onPress={() => router.push('/login')} />
      )}
    </Screen>
  );
}

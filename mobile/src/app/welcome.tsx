import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { Text, View } from 'react-native';

import { Button, Chips, Logo, Screen, Star, T, colors, useWide, type IconName } from '@/components/ui';
import { useConfig } from '@/lib/api';
import { useI18n } from '@/lib/i18n';
import { prefs } from '@/lib/prefs';

const LANGUAGES = [['so', 'Soomaali'], ['ar', 'العربية'], ['en', 'English']] as const;

export default function Welcome() {
  const { t, lang, setLang, row } = useI18n();
  const wide = useWide();
  const photo = useConfig().data?.tenant.profile_image_url;
  const enter = async (to: '/' | '/login') => {
    await prefs.set('welcomed', '1');
    router.replace('/');
    if (to === '/login') router.push('/login');
  };
  const points: [IconName, string][] = [['headset', t.welcome1], ['download', t.welcome2], ['chatbubbles', t.welcome3]];

  return (
    <Screen narrow={!wide}>
      <View style={{ flexDirection: wide ? row : 'column', gap: 28, paddingTop: wide ? 48 : 16 }}>
        <View className="items-center gap-4 overflow-hidden rounded-3xl border border-accent bg-card p-8" style={{ flex: wide ? 1 : undefined, justifyContent: 'center' }}>
          <Star size={140} top={-40} left="-10%" />
          <Star size={110} top={150} left="82%" />
          <Logo size={wide ? 200 : 140} uri={photo} />
          <Text className="text-3xl font-extrabold tracking-widest text-accent">SH MAXAMEDNUR</Text>
          <Text className="text-center text-xl font-bold text-white" style={{ writingDirection: 'rtl' }}>تطبيق الشيخ محمد نور إبراهيم</Text>
        </View>

        <View className="justify-center gap-4" style={{ flex: wide ? 1 : undefined }}>
          <T className="text-2xl font-bold text-white">{t.welcomeTitle}</T>
          <T className="leading-6 text-muted">{t.welcomeLead}</T>
          {points.map(([icon, label]) => (
            <View key={icon} className="items-center gap-3" style={{ flexDirection: row }}>
              <View className="h-10 w-10 items-center justify-center rounded-full bg-card">
                <Ionicons name={icon} size={20} color={colors.accent} />
              </View>
              <T className="flex-1 text-white">{label}</T>
            </View>
          ))}
          <Chips options={LANGUAGES} value={lang} onChange={setLang} />
          <Button label={t.signIn} icon="log-in" onPress={() => enter('/login')} />
          <Button quiet label={t.guest} onPress={() => enter('/')} />
        </View>
      </View>
    </Screen>
  );
}

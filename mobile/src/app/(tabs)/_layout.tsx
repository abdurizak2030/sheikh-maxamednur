/**
 * The original website's shell: a side bar with the sheikh's name, the sections and the
 * account at the bottom on wide screens; a bottom bar on phones. The mini player sits
 * above the bottom bar, or in the side bar.
 */
import { Ionicons } from '@expo/vector-icons';
import { Redirect, router } from 'expo-router';
import { Tabs } from 'expo-router/js-tabs';
import { useEffect, useState, type ComponentProps } from 'react';
import { Pressable, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { MiniPlayer } from '@/components/MiniPlayer';
import { Logo, colors, gradient, useWide, type IconName } from '@/components/ui';
import { auth, useAuth } from '@/lib/auth';
import { useI18n } from '@/lib/i18n';
import { prefs } from '@/lib/prefs';
import { LinearGradient } from 'expo-linear-gradient';

// route, string key, icon, shown in the phone bar (the side bar shows all)
const TABS = [
  ['index', 'home', 'home', true],
  ['library', 'funuun', 'book', true],
  ['gallery', 'gallery', 'images', false],
  ['downloads', 'downloads', 'download', true],
  ['account', 'account', 'person', true],
  // Reached from the home screen and Account on phones.
  ['videos', 'videos', 'videocam', false],
  ['reports', 'reportsShort', 'chatbubbles', false],
] as const satisfies readonly (readonly [string, string, string, boolean])[];

type BarProps = Parameters<NonNullable<ComponentProps<typeof Tabs>['tabBar']>>[0];

const icon = (name: string, on: boolean) => (on ? name : `${name}-outline`) as IconName;

function SideBar({ state, navigateToTab }: BarProps) {
  const { t, row } = useI18n();
  const { session } = useAuth();
  const insets = useSafeAreaInsets();
  const name = session?.user.user_metadata?.full_name || session?.user.user_metadata?.name || session?.user.email;
  return (
    <View className="border-line bg-deep px-4" style={{ width: 256, paddingTop: insets.top + 20, paddingBottom: 16, borderEndWidth: 1 }}>
      <View className="mb-8 items-center gap-3 px-1" style={{ flexDirection: row }}>
        <Logo size={40} />
        <View className="flex-1">
          <Text className="text-sm font-extrabold text-white" numberOfLines={1}>Sh. Maxamednur</Text>
          <Text className="text-xs text-muted" numberOfLines={1}>Sh. Maxamednur Ibraahim</Text>
        </View>
      </View>
      <View className="flex-1 gap-1">
        {TABS.filter(([n]) => n !== 'account').map(([routeName, label, glyph]) => {
          const route = state.routes.find((r) => r.name === routeName);
          if (!route) return null;
          const on = state.routes[state.index]?.name === routeName;
          return (
            <Pressable key={routeName} accessibilityRole="tab" accessibilityState={{ selected: on }}
              onPress={() => navigateToTab(route.key)} className="overflow-hidden rounded-xl active:opacity-80">
              {on ? (
                <LinearGradient colors={['rgba(139,92,246,0.22)', 'rgba(236,72,153,0.10)']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}
                  style={{ position: 'absolute', inset: 0, borderRadius: 12, borderWidth: 1, borderColor: 'rgba(139,92,246,0.35)' }} />
              ) : null}
              <View className="items-center gap-3 px-3.5 py-2.5" style={{ flexDirection: row }}>
                <Ionicons name={icon(glyph, on)} size={19} color={on ? colors.white : colors.muted} />
                <Text className={`text-sm font-bold ${on ? 'text-white' : 'text-muted'}`}>{t[label]}</Text>
              </View>
            </Pressable>
          );
        })}
      </View>
      <View className="mb-3"><MiniPlayer compact /></View>
      <View className="gap-1 border-t border-line pt-4">
        {session ? (
          <>
            <Pressable accessibilityRole="tab" onPress={() => { const r = state.routes.find((x) => x.name === 'account'); if (r) navigateToTab(r.key); }}
              className={`items-center gap-3 rounded-xl px-3.5 py-2.5 active:opacity-80 ${state.routes[state.index]?.name === 'account' ? 'bg-white/10' : ''}`}
              style={{ flexDirection: row }}>
              <LinearGradient colors={[...gradient]} style={{ width: 26, height: 26, borderRadius: 13, alignItems: 'center', justifyContent: 'center' }}>
                <Text className="text-xs font-black text-white">{(name ?? '?').slice(0, 2).toUpperCase()}</Text>
              </LinearGradient>
              <Text className="flex-1 text-sm font-bold text-white" numberOfLines={1}>{name}</Text>
            </Pressable>
            <Pressable accessibilityRole="button" onPress={() => auth.signOut()}
              className="items-center gap-3 rounded-xl px-3.5 py-2.5 active:opacity-80" style={{ flexDirection: row }}>
              <Ionicons name="log-out-outline" size={19} color={colors.muted} />
              <Text className="text-sm font-bold text-muted">{t.signOut}</Text>
            </Pressable>
          </>
        ) : (
          <Pressable accessibilityRole="button" onPress={() => router.push('/login')} className="active:opacity-80">
            <LinearGradient colors={[...gradient]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}
              style={{ flexDirection: row, alignItems: 'center', justifyContent: 'center', gap: 8, borderRadius: 12, paddingVertical: 10 }}>
              <Ionicons name="person" size={16} color={colors.white} />
              <Text className="text-sm font-bold text-white">{t.signIn}</Text>
            </LinearGradient>
          </Pressable>
        )}
      </View>
    </View>
  );
}

function BottomBar({ state, navigateToTab }: BarProps) {
  const { t, rtl } = useI18n();
  const insets = useSafeAreaInsets();
  const shown = TABS.filter(([, , , onPhone]) => onPhone);
  // Phone bar: Home, Library, Search, Downloads, Profile (search opens its own screen).
  const items: (readonly [string, string, string, ...unknown[]])[] = [shown[0], shown[1], ['search', 'search', 'search'], shown[2], shown[3]];
  const ordered = rtl ? [...items].reverse() : items;
  return (
    <View>
      <MiniPlayer />
      <View className="flex-row border-t border-line bg-deep" style={{ paddingBottom: insets.bottom, height: 64 + insets.bottom }}>
        {ordered.map(([routeName, label, glyph]) => {
          const route = state.routes.find((r) => r.name === routeName);
          if (!route && routeName !== 'search') return null;
          const on = state.routes[state.index]?.name === routeName;
          return (
            <Pressable key={routeName} accessibilityRole="tab" accessibilityLabel={t[label as keyof typeof t] as string} accessibilityState={{ selected: on }}
              onPress={() => (route ? navigateToTab(route.key) : router.push('/search'))} className="flex-1 items-center justify-center gap-1 px-0.5">
              <Ionicons name={icon(glyph, on)} size={22} color={on ? colors.accent : colors.muted} />
              <Text className={`font-bold ${on ? 'text-white' : 'text-muted'}`} style={{ fontSize: 10.5 }} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7}>{t[label as keyof typeof t] as string}</Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

export default function TabsLayout() {
  const { t, rtl } = useI18n();
  const wide = useWide();
  const [welcomed, setWelcomed] = useState<boolean>();
  useEffect(() => {
    prefs.get('welcomed').then((v) => setWelcomed(v === '1'));
  }, []);
  if (welcomed === undefined) return null;
  if (!welcomed) return <Redirect href="/welcome" />;

  return (
    <Tabs
      key={`${rtl}-${wide}`}
      tabBar={(props) => (wide ? <SideBar {...props} /> : <BottomBar {...props} />)}
      screenOptions={{
        headerShown: false,
        tabBarPosition: wide ? (rtl ? 'right' : 'left') : 'bottom',
        sceneStyle: { backgroundColor: colors.ink },
      }}>
      {TABS.map(([name, label]) => (
        <Tabs.Screen key={name} name={name} options={{ title: t[label] }} />
      ))}
    </Tabs>
  );
}

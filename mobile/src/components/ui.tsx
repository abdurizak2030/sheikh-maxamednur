import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import type { ComponentProps, ReactNode } from 'react';
import {
  ActivityIndicator, Pressable, ScrollView, Text, TextInput, View, useWindowDimensions,
  type TextInputProps, type TextProps,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { colors, gradient } from '@/lib/brand';
import { useI18n } from '@/lib/i18n';
import { isArabic } from '@/lib/text';

export { colors, gradient };
export type IconName = ComponentProps<typeof Ionicons>['name'];

export const logo = require('@/assets/branding/logo.png');

/** Desktop and laptop layout: side navigation and multi-column grids. */
export const WIDE = 900;
export const useWide = () => useWindowDimensions().width >= WIDE;

/**
 * Word order follows the text's own language. Alignment follows the interface,
 * except for long reading text (`reading`), which aligns with its content.
 */
export function T({ children, style, reading, ...props }: TextProps & { reading?: boolean }) {
  const { rtl } = useI18n();
  const arabic = typeof children === 'string' ? isArabic(children) : rtl;
  const right = reading ? arabic : rtl;
  return (
    <Text
      {...props}
      style={[{ textAlign: right ? 'right' : 'left', writingDirection: arabic ? 'rtl' : 'ltr' }, style]}>
      {children}
    </Text>
  );
}

/** Eight-pointed star (two rotated squares), the Islamic geometric background motif. */
export function Star({ size, top, left }: { size: number; top: number; left: `${number}%` }) {
  return (
    <View pointerEvents="none" style={{ position: 'absolute', top, left, width: size, height: size, opacity: 0.12 }}>
      {['0deg', '45deg'].map((rotate) => (
        <View
          key={rotate}
          style={{ position: 'absolute', width: size, height: size, borderWidth: 1.5, borderColor: colors.accent, transform: [{ rotate }] }}
        />
      ))}
    </View>
  );
}

export function Logo({ size, uri }: { size: number; uri?: string | null }) {
  return (
    <View style={{ width: size, height: size, borderRadius: Math.round(size * 0.28), overflow: 'hidden', backgroundColor: colors.card }}>
      <Image source={uri ? { uri, cacheKey: uri.split('?')[0] } : logo} style={{ width: '100%', height: '100%' }} contentFit="cover"
        accessibilityLabel="SH MAXAMEDNUR" />
    </View>
  );
}

/** Two soft purple and pink lights behind the page, as on the website. */
export function Glow() {
  return (
    <>
      <View pointerEvents="none" style={{ position: 'absolute', top: -160, right: -120, width: 380, height: 380, borderRadius: 190, backgroundColor: '#8B5CF6', opacity: 0.12 }} />
      <View pointerEvents="none" style={{ position: 'absolute', top: 260, left: -160, width: 320, height: 320, borderRadius: 160, backgroundColor: '#EC4899', opacity: 0.07 }} />
    </>
  );
}

/** Purple-to-pink fill. */
export function Gradient({ children, style, colors: pair = gradient, className }: {
  children?: ReactNode; style?: object; colors?: readonly [string, string]; className?: string;
}) {
  return (
    <LinearGradient colors={pair as unknown as [string, string]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={style} className={className}>
      {children}
    </LinearGradient>
  );
}

export function Screen({ children, title, back, narrow, footer }: {
  children: ReactNode; title?: string; back?: boolean; narrow?: boolean; footer?: ReactNode;
}) {
  const insets = useSafeAreaInsets();
  const { t, row, rtl } = useI18n();
  const wide = useWide();
  const column = { width: '100%' as const, maxWidth: narrow ? 560 : 1080, alignSelf: 'center' as const, paddingHorizontal: wide ? 28 : 16 };
  return (
    <View className="flex-1 overflow-hidden bg-ink" style={{ paddingTop: insets.top }}>
      <Glow />
      {title ? (
        <View style={[column, { flexDirection: row, alignItems: 'center', gap: 12, paddingVertical: wide ? 20 : 12 }]}>
          {back ? (
            <Pressable accessibilityRole="button" accessibilityLabel={t.back} hitSlop={12}
              onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))}>
              <Ionicons name={rtl ? 'arrow-forward' : 'arrow-back'} size={24} color={colors.white} />
            </Pressable>
          ) : null}
          <T className={`flex-1 font-extrabold text-white ${wide ? 'text-3xl' : 'text-2xl'}`} numberOfLines={1}>{title}</T>
        </View>
      ) : null}
      <ScrollView className="flex-1" contentContainerStyle={[column, { paddingTop: 4, paddingBottom: 40, gap: 12 }]}
        keyboardShouldPersistTaps="handled">
        {children}
      </ScrollView>
      {footer}
    </View>
  );
}

/** One column on phones, two or three on larger screens. */
export function Grid({ children, min = 340 }: { children: ReactNode[]; min?: number }) {
  const { row } = useI18n();
  const wide = useWide();
  if (!wide) return <View style={{ gap: 12 }}>{children}</View>;
  return (
    <View style={{ flexDirection: row, flexWrap: 'wrap', gap: 14 }}>
      {children.map((child, i) => (
        <View key={i} style={{ flexBasis: min, flexGrow: 1, maxWidth: '49.3%' }}>{child}</View>
      ))}
    </View>
  );
}

export const Section = ({ title }: { title: string }) => (
  <T className="mt-3 text-base font-bold text-accent">{title}</T>
);

export function Card({ children }: { children: ReactNode }) {
  return <View className="gap-3 rounded-2xl border border-line bg-card p-4">{children}</View>;
}

export function Row({ title, subtitle, cover, icon = 'book', onPress, trailing }: {
  title: string; subtitle?: string; cover?: string | null; icon?: IconName; onPress?: () => void; trailing?: ReactNode;
}) {
  const { row } = useI18n();
  return (
    <View className="items-center gap-3 rounded-2xl border border-line bg-card p-3" style={{ flexDirection: row }}>
      <Pressable accessibilityRole={onPress ? 'button' : undefined} onPress={onPress} disabled={!onPress}
        className="flex-1 items-center gap-3 active:opacity-80" style={{ flexDirection: row }}>
        <Cover uri={cover} icon={icon} size={56} />
        <View className="flex-1">
          <T className="text-base font-semibold text-white" numberOfLines={2}>{title}</T>
          {subtitle ? <T className="mt-1 text-xs text-muted" numberOfLines={2}>{subtitle}</T> : null}
        </View>
      </Pressable>
      {trailing}
    </View>
  );
}

export function Cover({ uri, icon = 'book', size }: { uri?: string | null; icon?: IconName; size: number }) {
  return (
    <View className="items-center justify-center overflow-hidden rounded-xl bg-deep" style={{ width: size, height: size }}>
      {uri ? (
        // Signed URLs change on every request, so cache by the path alone.
        <Image source={{ uri, cacheKey: uri.split('?')[0] }} style={{ width: size, height: size }} contentFit="cover" />
      ) : (
        <Ionicons name={icon} size={size * 0.45} color={colors.accent} />
      )}
    </View>
  );
}

export function Button({ label, icon, onPress, quiet, disabled, busy }: {
  label: string; icon?: IconName; onPress: () => void; quiet?: boolean; disabled?: boolean; busy?: boolean;
}) {
  const { row } = useI18n();
  const tint = colors.white;
  const inner = (
    <>
      {busy ? <ActivityIndicator size="small" color={tint} /> : icon ? <Ionicons name={icon} size={18} color={tint} /> : null}
      <Text className="font-bold" style={{ color: tint }}>{label}</Text>
    </>
  );
  const shape = { flexDirection: row, alignItems: 'center', justifyContent: 'center', gap: 8, borderRadius: 999, paddingHorizontal: 24, paddingVertical: 12 } as const;
  return (
    <Pressable accessibilityRole="button" accessibilityState={{ disabled: !!disabled || !!busy }} onPress={onPress}
      disabled={disabled || busy} className="active:opacity-80" style={{ opacity: disabled ? 0.5 : 1 }}>
      {quiet ? (
        <View style={[shape, { borderWidth: 1, borderColor: colors.line, backgroundColor: 'rgba(255,255,255,0.05)' }]}>{inner}</View>
      ) : (
        <Gradient style={shape}>{inner}</Gradient>
      )}
    </Pressable>
  );
}

export function Chips<V extends string>({ options, value, onChange }: {
  options: readonly (readonly [V, string])[]; value: V; onChange: (v: V) => void;
}) {
  const { row } = useI18n();
  return (
    <View style={{ flexDirection: row, flexWrap: 'wrap', gap: 8 }}>
      {options.map(([key, label]) => (
        <Pressable key={key} accessibilityRole="button" accessibilityState={{ selected: value === key }}
          onPress={() => onChange(key)} className={`rounded-full px-4 py-2 ${value === key ? 'bg-accent' : 'bg-card'}`}>
          <Text className={`font-bold ${value === key ? 'text-white' : 'text-white'}`}>{label}</Text>
        </Pressable>
      ))}
    </View>
  );
}

export function Field({ label, style, ...props }: TextInputProps & { label: string }) {
  const { rtl } = useI18n();
  return (
    <View className="gap-1">
      <T className="text-xs text-muted">{label}</T>
      <TextInput accessibilityLabel={label} placeholderTextColor={colors.muted}
        className="rounded-xl border border-line bg-deep px-4 py-3 text-base text-white"
        style={[{ textAlign: rtl ? 'right' : 'left' }, props.multiline ? { minHeight: 120, textAlignVertical: 'top' } : null, style]}
        {...props} />
    </View>
  );
}

export const Message = ({ text, good }: { text: string; good?: boolean }) => (
  <View accessibilityLiveRegion="polite" accessibilityRole="alert" className="rounded-xl p-3"
    style={{ borderWidth: 1, borderColor: good ? colors.good : colors.bad }}>
    <Text className="text-center font-semibold" style={{ color: good ? colors.good : colors.bad }}>{text}</Text>
  </View>
);

export const Notice = ({ text }: { text: string }) => (
  <View className="items-center rounded-2xl border border-line bg-card/50 p-6">
    <Text className="text-center text-muted">{text}</Text>
  </View>
);

/** Loading, error and empty states for a query result. */
export function Query<D>({ query, children }: {
  query: { data: D | undefined; isError: boolean; refetch: () => unknown };
  children: (data: D) => ReactNode;
}) {
  const { t } = useI18n();
  if (query.data !== undefined) {
    return Array.isArray(query.data) && !query.data.length ? <Notice text={t.empty} /> : <>{children(query.data)}</>;
  }
  if (query.isError) {
    return (
      <View className="items-center gap-3">
        <Notice text={t.error} />
        <Button label={t.retry} icon="refresh" onPress={() => query.refetch()} />
      </View>
    );
  }
  return <ActivityIndicator accessibilityLabel={t.loading} color={colors.accent} style={{ padding: 24 }} />;
}

/** Grouped lists and chips used by the profile, settings and player layouts. */
import { Ionicons } from '@expo/vector-icons';
import { Children, Fragment, type ReactNode } from 'react';
import { Pressable, Text, View } from 'react-native';

import { T, colors, type IconName } from './ui';
import { useI18n } from '@/lib/i18n';

export function Group({ title, children }: { title?: string; children: ReactNode }) {
  const items = Children.toArray(children).filter(Boolean);
  return (
    <View className="gap-2">
      {title ? <T className="px-1 text-sm font-bold text-accent">{title}</T> : null}
      <View className="overflow-hidden rounded-3xl border border-line bg-card/60">
        {items.map((child, i) => (
          <Fragment key={i}>
            {i ? <View className="h-px bg-card" /> : null}
            {child}
          </Fragment>
        ))}
      </View>
    </View>
  );
}

/** Icon in a square tile, label, optional value, and a chevron at the far side. */
export function Item({ icon, label, value, onPress, selected }: {
  icon: IconName; label: string; value?: string; onPress: () => void; selected?: boolean;
}) {
  const { row, rtl } = useI18n();
  return (
    <Pressable accessibilityRole="button" accessibilityState={{ selected }} onPress={onPress}
      className="items-center gap-3 px-3 py-3 active:bg-card" style={{ flexDirection: row, minHeight: 64 }}>
      <View className="h-11 w-11 items-center justify-center rounded-2xl bg-ink">
        <Ionicons name={icon} size={22} color={colors.accent} />
      </View>
      <T className="flex-1 text-base text-white">{label}</T>
      {value ? <Text className="text-sm text-muted">{value}</Text> : null}
      <Ionicons name={selected === undefined ? (rtl ? 'chevron-back' : 'chevron-forward') : selected ? 'checkmark-circle' : 'ellipse-outline'}
        size={20} color={selected ? colors.accent : colors.muted} />
    </Pressable>
  );
}

export function Pill({ icon, label, onPress, active, iconOnly, disabled }: {
  icon: IconName; label: string; onPress: () => void; active?: boolean; iconOnly?: boolean; disabled?: boolean;
}) {
  const { row } = useI18n();
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ selected: !!active, disabled: !!disabled }}
      onPress={onPress} disabled={disabled}
      className={`items-center justify-center gap-2 rounded-full border bg-card/60 px-4 py-3 active:opacity-80 ${active ? 'border-accent' : 'border-line'}`}
      style={{ flexDirection: row, opacity: disabled ? 0.45 : 1 }}>
      <Ionicons name={icon} size={18} color={active ? colors.accent : colors.white} />
      {iconOnly ? null : <Text className="text-sm text-white">{label}</Text>}
    </Pressable>
  );
}

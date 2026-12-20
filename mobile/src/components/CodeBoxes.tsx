import { useRef, useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';

import { colors } from '@/lib/brand';

/** One box per digit of the email code. A single hidden field takes the typing, paste and autofill. */
export function CodeBoxes({ value, onChange, length = 6, label }: {
  value: string; onChange: (v: string) => void; length?: number; label: string;
}) {
  const input = useRef<TextInput>(null);
  const [focused, setFocused] = useState(false);
  return (
    <Pressable accessibilityRole="none" onPress={() => input.current?.focus()} className="gap-1">
      <Text className="text-xs text-muted">{label}</Text>
      <View className="flex-row justify-between gap-2" style={{ direction: 'ltr' }}>
        {Array.from({ length }, (_, i) => {
          const active = focused && (i === value.length || (i === length - 1 && value.length === length));
          return (
            <View key={i} className="flex-1 items-center justify-center rounded-xl bg-deep"
              style={{ height: 56, maxWidth: 56, borderWidth: active ? 2 : 1, borderColor: active ? colors.accent : colors.line }}>
              <Text className="text-2xl font-bold text-white">{value[i] ?? ''}</Text>
            </View>
          );
        })}
      </View>
      <TextInput ref={input} accessibilityLabel={label} value={value} autoFocus
        onChangeText={(v) => onChange(v.replace(/\D/g, '').slice(0, length))}
        onFocus={() => setFocused(true)} onBlur={() => setFocused(false)}
        keyboardType="number-pad" inputMode="numeric" autoComplete="one-time-code" textContentType="oneTimeCode"
        maxLength={length} caretHidden
        style={{ position: 'absolute', width: 1, height: 1, opacity: 0 }} />
    </Pressable>
  );
}

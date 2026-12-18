import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { Pressable, Text, TextInput, View, type TextInputProps } from 'react-native';

import { colors } from '@/lib/brand';
import { useI18n } from '@/lib/i18n';
import { passwordStrength } from '@/lib/password';

const tone = { weak: '#EF4444', fair: '#EAB308', strong: '#22C55E' } as const;

/** A hidden password box with a show/hide eye and, when asked, a red/yellow/green strength bar. */
export function PasswordField({ label, showStrength, value, ...props }: TextInputProps & {
  label: string; value: string; showStrength?: boolean;
}) {
  const { t, rtl } = useI18n();
  const [visible, setVisible] = useState(false);
  const level = passwordStrength(value);
  const filled = level === 'strong' ? 3 : level === 'fair' ? 2 : 1;
  const words = { weak: t.strengthWeak, fair: t.strengthFair, strong: t.strengthStrong };

  return (
    <View className="gap-1">
      <Text className="text-xs text-muted">{label}</Text>
      <View className="flex-row items-center rounded-xl border border-line bg-deep"
        style={{ flexDirection: rtl ? 'row-reverse' : 'row' }}>
        <TextInput accessibilityLabel={label} placeholderTextColor={colors.muted} value={value}
          secureTextEntry={!visible} autoCapitalize="none" autoCorrect={false} spellCheck={false}
          className="flex-1 px-4 py-3 text-base text-white" style={{ textAlign: rtl ? 'right' : 'left' }} {...props} />
        <Pressable accessibilityRole="button" accessibilityLabel={visible ? t.hidePassword : t.showPassword}
          hitSlop={8} onPress={() => setVisible(!visible)} className="px-3 py-3">
          <Ionicons name={visible ? 'eye-off-outline' : 'eye-outline'} size={20} color={colors.muted} />
        </Pressable>
      </View>
      {showStrength && value ? (
        <View accessibilityLiveRegion="polite" className="gap-1 pt-1">
          <View className="flex-row gap-1">
            {[1, 2, 3].map((i) => (
              <View key={i} className="h-1.5 flex-1 rounded-full"
                style={{ backgroundColor: i <= filled ? tone[level] : colors.line }} />
            ))}
          </View>
          <Text className="text-xs font-semibold" style={{ color: tone[level] }}>{words[level]}</Text>
        </View>
      ) : null}
    </View>
  );
}

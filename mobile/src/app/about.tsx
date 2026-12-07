import Constants from 'expo-constants';
import { Text, View } from 'react-native';

import { Card, Logo, Screen, T } from '@/components/ui';
import { useI18n } from '@/lib/i18n';

export default function About() {
  const { t } = useI18n();
  return (
    <Screen back narrow title={t.about}>
      <Card>
        <View className="items-center gap-3">
          <Logo size={120} />
          <Text className="text-2xl font-extrabold text-accent">SH MAXAMEDNUR</Text>
          <Text className="text-lg text-white" style={{ writingDirection: 'rtl' }}>تطبيق الشيخ محمد نور إبراهيم</Text>
          <T className="text-center text-muted">{t.aboutText}</T>
          <Text className="text-xs text-muted">{`${t.version} ${Constants.expoConfig?.version ?? '1.0.0'}`}</Text>
        </View>
      </Card>
    </Screen>
  );
}

import { Image } from 'expo-image';
import { router } from 'expo-router';
import { useState } from 'react';
import { Text, View } from 'react-native';

import { Button, Card, Field, Message, Screen, T } from '@/components/ui';
import { useAuth } from '@/lib/auth';
import { chooseAvatar, removeAvatar, useAvatar } from '@/lib/avatar';
import { useI18n } from '@/lib/i18n';
import { useActions, useProfile } from '@/lib/user';

export default function EditProfile() {
  const { t } = useI18n();
  const { session } = useAuth();
  const userId = session?.user.id;
  const avatar = useAvatar(userId);
  const profile = useProfile().data;
  const { setName } = useActions();
  // Shows the saved name until the person starts typing.
  const [typed, setValue] = useState<string | null>(null);
  const name = typed ?? profile?.full_name ?? '';
  const [result, setResult] = useState<{ ok: boolean; text: string }>();

  const run = async (action: () => Promise<unknown>) => {
    setResult(undefined);
    try {
      if ((await action()) !== false) setResult({ ok: true, text: t.saved });
    } catch (e) {
      setResult({ ok: false, text: `${t.failed}: ${(e as Error).message}` });
    }
  };

  if (!userId) {
    return (
      <Screen back narrow title={t.editProfile}>
        <Card>
          <T className="text-white">{t.needSignIn}</T>
          <Button label={t.signIn} onPress={() => router.push('/login')} />
        </Card>
      </Screen>
    );
  }
  return (
    <Screen back narrow title={t.editProfile}>
      <Card>
        <View className="items-center gap-3">
          <View className="h-28 w-28 items-center justify-center overflow-hidden rounded-full border-2 border-accent bg-ink">
            {avatar ? <Image source={{ uri: avatar }} style={{ width: '100%', height: '100%' }} contentFit="cover" />
              : <Text className="text-4xl font-bold text-accent">{(name || session.user.email || '?').slice(0, 1).toUpperCase()}</Text>}
          </View>
          <Button label={t.changePhoto} icon="camera" onPress={() => run(() => chooseAvatar(userId))} />
          {avatar ? <Button quiet label={t.removePhoto} icon="trash" onPress={() => run(() => removeAvatar(userId))} /> : null}
          <T className="text-xs text-muted">{t.photoLocal}</T>
        </View>
        <Field label={t.fullName} value={name} onChangeText={setValue} maxLength={200} />
        {result ? <Message good={result.ok} text={result.text} /> : null}
        <Button label={t.save} icon="save" disabled={!name.trim()} onPress={() => run(() => setName(name))} />
      </Card>
    </Screen>
  );
}

/** Lets a person delete their own account from inside the app (a Google Play requirement). */
import { router } from 'expo-router';
import { useState } from 'react';

import { SignInGate } from '@/components/SignInGate';
import { Button, Card, Message, Screen, T } from '@/components/ui';
import { auth } from '@/lib/auth';
import { useI18n } from '@/lib/i18n';
import { serverRequest } from '@/lib/server';

export default function DeleteAccount() {
  const { t } = useI18n();
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const remove = async () => {
    if (!confirm) return setConfirm(true);
    setBusy(true);
    setError('');
    try {
      await serverRequest('POST', 'me/delete');
      await auth.signOut();
      router.replace('/');
    } catch (e) {
      setError(`${t.failed}: ${e instanceof Error ? e.message : ''}`);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen back narrow title={t.deleteAccount}>
      {/* Shown signed out too: Google Play asks that the deletion page names the app, gives the steps and says what is deleted. */}
      <Card>
        <T className="font-bold text-white">{t.deleteHow}</T>
        <T className="text-muted">{t.deleteSteps}</T>
      </Card>
      <SignInGate>
        <Card>
          <T className="text-white">{t.deleteNote}</T>
          {error ? <Message text={error} /> : null}
          <Button icon="trash" label={confirm ? t.deleteConfirm : t.deleteAccount} busy={busy} onPress={remove} />
        </Card>
      </SignInGate>
    </Screen>
  );
}

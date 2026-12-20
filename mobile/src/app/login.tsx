import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, Text, View } from 'react-native';

import { CodeBoxes } from '@/components/CodeBoxes';
import { CodeTimer } from '@/components/CodeTimer';
import { GoogleButton } from '@/components/GoogleButton';
import { PasswordField } from '@/components/PasswordField';
import { Button, Card, Field, Logo, Message, Screen, T } from '@/components/ui';
import { auth, useAuth, type Result } from '@/lib/auth';
import { useI18n } from '@/lib/i18n';
import { passwordStrength } from '@/lib/password';
import { prefs } from '@/lib/prefs';

export default function Login() {
  const { t } = useI18n();
  const { session, refresh } = useAuth();
  const { next } = useLocalSearchParams<{ next?: string }>();
  const [creating, setCreating] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [repeat, setRepeat] = useState('');
  const [result, setResult] = useState<Result>();
  const [busy, setBusy] = useState('');

  const run = async (what: string, action: () => Promise<Result>) => {
    setBusy(what);
    setResult(undefined);
    try {
      setResult(await action());
    } catch {
      setResult({ ok: false, message: 'authFailed' });
    } finally {
      setBusy('');
    }
  };

  const [code, setCode] = useState('');
  // A new email account, or one never confirmed, needs the code Neon sent to that address.
  const [needCode, setNeedCode] = useState(false);
  // When the last code was sent: Neon's codes last five minutes.
  const [sentAt, setSentAt] = useState(0);
  const [expired, setExpired] = useState(false);
  const codeSent = () => { setSentAt(Date.now()); setExpired(false); setCode(''); };

  // A finished sign-in goes straight in, even when the auth client sends no event.
  const enter = async (r: Result) => {
    if (r.ok && (r.message === 'signedIn' || r.message === 'registered')) await refresh().catch(() => null);
    return r;
  };

  const submit = () => {
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) return setResult({ ok: false, message: 'badEmail' });
    if (creating && passwordStrength(password) === 'weak') return setResult({ ok: false, message: 'passwordTooWeak' });
    if (creating && password !== repeat) return setResult({ ok: false, message: 'passwordMismatch' });
    run('email', async () => {
      const r = await (creating ? auth.register(name, email, password) : auth.signIn(email, password));
      if (r.message === 'confirmEmail' || r.message === 'notConfirmed') {
        codeSent();
        setNeedCode(true);
      }
      return enter(r);
    });
  };

  // Once signed in, go straight into the app: back to the page that asked, or home.
  useEffect(() => {
    if (!session) return;
    prefs.set('welcomed', '1').catch(() => {});
    const to = typeof next === 'string' && next.startsWith('/') && !next.startsWith('//') && next !== '/login' ? next : '/';
    router.replace(to as never);
  }, [session, next]);

  return (
    <Screen back narrow title={creating ? t.register : t.signIn}>
      <View className="items-center py-2">
        <Logo size={96} />
      </View>

      {session ? null : needCode ? (
        <Card>
          <T className="text-white">{t.confirmEmail}</T>
          <T className="text-muted">{email.trim()}</T>
          <CodeBoxes label={t.code} value={code} onChange={setCode} />
          <CodeTimer sentAt={sentAt} seconds={300} onExpired={() => setExpired(true)} />
          {result && result.message !== 'confirmEmail' && result.message !== 'notConfirmed'
            ? <Message good={result.ok} text={t[result.message]} /> : null}
          <Button label={t.verify} busy={busy === 'code'} disabled={code.length < 6 || expired}
            onPress={() => run('code', async () => enter(await auth.verifyCode(email, code, password)))} />
          <Pressable accessibilityRole="button" onPress={() => run('resend', async () => {
            const r = await auth.resendCode(email);
            if (r.ok) codeSent();
            return r;
          })}>
            <Text className="text-center font-semibold text-accent">{t.resendCode}</Text>
          </Pressable>
          <Pressable accessibilityRole="button" onPress={() => { setNeedCode(false); setCode(''); setResult(undefined); }}>
            <Text className="text-center text-muted">{t.back}</Text>
          </Pressable>
        </Card>
      ) : (
        <Card>
          <GoogleButton label={t.google} busy={busy === 'google'} onPress={() => run('google', auth.google)} />
          <Text className="text-center text-muted">{t.or}</Text>
          {creating ? <Field label={t.fullName} value={name} onChangeText={setName} autoComplete="name" /> : null}
          <Field label={t.email} value={email} onChangeText={setEmail} autoCapitalize="none" autoComplete="email"
            keyboardType="email-address" />
          <PasswordField label={t.password} value={password} onChangeText={setPassword} showStrength={creating}
            autoComplete={creating ? 'new-password' : 'current-password'} onSubmitEditing={creating ? undefined : submit} />
          {creating ? (
            <PasswordField label={t.confirmPassword} value={repeat} onChangeText={setRepeat} autoComplete="new-password"
              onSubmitEditing={submit} />
          ) : null}
          {result ? <Message good={result.ok} text={t[result.message]} /> : null}
          <Button label={creating ? t.register : t.signIn} busy={busy === 'email'} disabled={!email || !password || (creating && !repeat)}
            onPress={submit} />
          <Pressable accessibilityRole="button" onPress={() => { setCreating(!creating); setRepeat(''); setResult(undefined); }}>
            <Text className="text-center font-semibold text-accent">{creating ? t.haveAccount : t.noAccount}</Text>
          </Pressable>
          {!creating ? (
            <Pressable accessibilityRole="button" onPress={() =>
              email.trim() ? run('reset', () => auth.reset(email)) : setResult({ ok: false, message: 'badEmail' })}>
              <Text className="text-center text-muted">{t.forgot}</Text>
            </Pressable>
          ) : null}
        </Card>
      )}
    </Screen>
  );
}

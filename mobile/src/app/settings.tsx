import { router } from 'expo-router';
import { Share } from 'react-native';

import { Group, Item } from '@/components/layout';
import { Button, Screen } from '@/components/ui';
import { auth, useAuth } from '@/lib/auth';
import { useI18n } from '@/lib/i18n';
import { useProfile } from '@/lib/user';

const LANGUAGE_NAMES = { ar: 'العربية', so: 'Soomaali', en: 'English' };

export default function Settings() {
  const { t, lang } = useI18n();
  const { session, staff } = useAuth();
  const role = useProfile().data?.role;
  const isStaff = staff || (!!role && role !== 'user');
  return (
    <Screen back narrow title={t.settings}>
      <Group title={t.preferences}>
        <Item icon="notifications-outline" label={t.notifications} onPress={() => router.push('/notifications')} />
        <Item icon="globe-outline" label={t.language} value={LANGUAGE_NAMES[lang]} onPress={() => router.push('/language')} />
        <Item icon="moon-outline" label={t.appearance} value={t.dark} onPress={() => router.push('/appearance')} />
      </Group>
      <Group title={t.help}>
        <Item icon="help-buoy-outline" label={t.helpSupport} onPress={() => router.push('/reports')} />
        <Item icon="information-circle-outline" label={t.about} onPress={() => router.push('/about')} />
        <Item icon="share-social-outline" label={t.shareApp}
          onPress={() => { Share.share({ message: 'SH MAXAMEDNUR · تطبيق الشيخ محمد نور إبراهيم' }).catch(() => {}); }} />
        <Item icon="lock-closed-outline" label={t.privacy} onPress={() => router.push('/privacy' as never)} />
        {session ? <Item icon="trash-outline" label={t.deleteAccount} onPress={() => router.push('/delete-account' as never)} /> : null}
        {isStaff ? <Item icon="shield-checkmark-outline" label={t.admin} onPress={() => router.push('/admin')} /> : null}
      </Group>
      {session ? (
        <Button quiet icon="log-out-outline" label={t.signOut} onPress={() => auth.signOut()} />
      ) : (
        <Button icon="log-in" label={`${t.signIn} / ${t.register}`} onPress={() => router.push('/login')} />
      )}
    </Screen>
  );
}

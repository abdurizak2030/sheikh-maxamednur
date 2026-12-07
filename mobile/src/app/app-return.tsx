/**
 * Google sign-in on phones comes back here (Neon Auth only returns to http(s) addresses).
 * The page passes the one-time code on to the app at shmaxamednur://login, which closes the sign-in window.
 */
import { Redirect } from 'expo-router';
import { useEffect } from 'react';
import { Platform } from 'react-native';

import { Screen, T } from '@/components/ui';

export default function AppReturn() {
  const web = Platform.OS === 'web';
  useEffect(() => {
    if (web) window.location.replace(`shmaxamednur://login${window.location.search}`);
  }, [web]);
  if (!web) return <Redirect href="/" />;
  return (
    <Screen narrow>
      <T className="text-center text-white">SH MAXAMEDNUR …</T>
    </Screen>
  );
}

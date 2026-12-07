/** Shows its children only to signed-in people; everyone else is asked to sign in first. */
import { router, usePathname } from 'expo-router';
import type { ReactNode } from 'react';

import { Button, Card, T } from '@/components/ui';
import { useAuth } from '@/lib/auth';
import { useI18n } from '@/lib/i18n';

export function SignInGate({ children }: { children: ReactNode }) {
  const { t } = useI18n();
  const { session, ready } = useAuth();
  const here = usePathname();
  if (!ready) return null;
  if (session) return <>{children}</>;
  return (
    <Card>
      <T className="text-white">{t.needSignIn}</T>
      <Button label={t.signIn} icon="log-in" onPress={() => router.push({ pathname: '/login', params: { next: here } })} />
    </Card>
  );
}

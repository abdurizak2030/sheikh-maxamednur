import { Suspense } from 'react';
import AuthPage from '@/components/pages/AuthPage';

export const metadata = { title: 'Sign In' };

export default function Page() {
  return (
    <Suspense fallback={null}>
      <AuthPage />
    </Suspense>
  );
}

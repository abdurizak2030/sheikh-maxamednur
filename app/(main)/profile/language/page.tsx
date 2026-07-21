import RequireAuth from '@/components/RequireAuth';
import LanguagePage from '@/components/pages/profile/LanguagePage';

export const metadata = { title: 'Language' };

export default function Page() {
  return (
    <RequireAuth>
      <LanguagePage />
    </RequireAuth>
  );
}

import RequireAuth from '@/components/RequireAuth';
import SettingsPage from '@/components/pages/profile/SettingsPage';

export const metadata = { title: 'Settings' };

export default function Page() {
  return (
    <RequireAuth>
      <SettingsPage />
    </RequireAuth>
  );
}

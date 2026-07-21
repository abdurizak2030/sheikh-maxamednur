import RequireAuth from '@/components/RequireAuth';
import ProfilePage from '@/components/pages/ProfilePage';

export const metadata = { title: 'Profile' };

export default function Page() {
  return (
    <RequireAuth>
      <ProfilePage />
    </RequireAuth>
  );
}

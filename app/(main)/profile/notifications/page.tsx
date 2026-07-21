import RequireAuth from '@/components/RequireAuth';
import NotificationsPage from '@/components/pages/profile/NotificationsPage';

export const metadata = { title: 'Notifications' };

export default function Page() {
  return (
    <RequireAuth>
      <NotificationsPage />
    </RequireAuth>
  );
}

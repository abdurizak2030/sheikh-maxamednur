import RequireAuth from '@/components/RequireAuth';
import ListeningHistoryPage from '@/components/pages/profile/ListeningHistoryPage';

export const metadata = { title: 'Listening History' };

export default function Page() {
  return (
    <RequireAuth>
      <ListeningHistoryPage />
    </RequireAuth>
  );
}

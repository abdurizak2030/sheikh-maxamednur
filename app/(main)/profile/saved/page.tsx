import RequireAuth from '@/components/RequireAuth';
import SavedContentPage from '@/components/pages/profile/SavedContentPage';

export const metadata = { title: 'Saved Content' };

export default function Page() {
  return (
    <RequireAuth>
      <SavedContentPage />
    </RequireAuth>
  );
}

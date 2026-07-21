import RequireAuth from '@/components/RequireAuth';
import ContactAdminPage from '@/components/pages/profile/ContactAdminPage';

export const metadata = { title: 'Contact Admin' };

export default function Page() {
  return (
    <RequireAuth>
      <ContactAdminPage />
    </RequireAuth>
  );
}

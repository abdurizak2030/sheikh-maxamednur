import RequireAuth from '@/components/RequireAuth';
import PersonalInfoPage from '@/components/pages/profile/PersonalInfoPage';

export const metadata = { title: 'Personal Information' };

export default function Page() {
  return (
    <RequireAuth>
      <PersonalInfoPage />
    </RequireAuth>
  );
}

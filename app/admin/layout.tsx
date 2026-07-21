import AdminGate from '@/components/admin/AdminGate';

export const metadata = { title: 'Admin Panel' };

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return <AdminGate>{children}</AdminGate>;
}

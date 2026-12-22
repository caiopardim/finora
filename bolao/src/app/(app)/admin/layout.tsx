import type { Metadata } from 'next';
import { AdminTabs } from '@/components/admin';
import { requireAdmin } from '@/lib/data';
export const metadata: Metadata = { title: 'Administração' };
export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  await requireAdmin();
  return <><h1 className="titulo mb-4">Administração</h1><AdminTabs />{children}</>;
}

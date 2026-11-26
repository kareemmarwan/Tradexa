import { setRequestLocale } from 'next-intl/server';
import { requireAdmin } from '@/lib/auth/session';
import { AdminSidebarNav } from '@/components/admin/sidebar-nav';
import { AdminMobileNav } from '@/components/admin/admin-mobile-nav';

export const dynamic = 'force-dynamic';

export default async function AdminLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: { locale: string };
}) {
  setRequestLocale(params.locale);
  const user = await requireAdmin(params.locale);

  return (
    <>
      {/* Mobile/tablet: sticky top bar + off-canvas drawer */}
      <AdminMobileNav email={user.email} fullName={user.profile?.full_name ?? null} />

    <div className="container flex flex-col gap-6 py-10 lg:flex-row lg:gap-6">
      <aside className="hidden lg:block lg:w-36 lg:shrink-0">
        <div className="lg:sticky lg:top-20">
          <AdminSidebarNav />
        </div>
      </aside>
        <div className="min-w-0 flex-1">{children}</div>
      </div>
    </>
  );
}

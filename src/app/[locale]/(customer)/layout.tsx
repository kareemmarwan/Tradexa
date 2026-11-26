import { setRequestLocale } from 'next-intl/server';
import { requireUser } from '@/lib/auth/session';
import { DashboardMobileNav, DashboardSidebar } from '@/components/dashboard/dashboard-nav';

export const dynamic = 'force-dynamic';

export default async function DashboardLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: { locale: string };
}) {
  setRequestLocale(params.locale);
  const user = await requireUser(params.locale);

  return (
    <>
      <DashboardMobileNav
        email={user.email}
        fullName={user.profile?.full_name ?? null}
      />

      <div className="container flex flex-col gap-6 py-10 lg:flex-row lg:gap-6">
        <aside className="hidden lg:block lg:w-44 lg:shrink-0">
          <div className="lg:sticky lg:top-20">
            <DashboardSidebar />
          </div>
        </aside>
        <div className="min-w-0 flex-1">{children}</div>
      </div>
    </>
  );
}

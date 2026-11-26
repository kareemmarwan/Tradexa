import { setRequestLocale } from 'next-intl/server';
import { getTranslations } from 'next-intl/server';
import { Link } from '@/i18n/navigation';
import {
  Inbox,
  BadgeCheck,
  HandCoins,
  Briefcase,
  Star,
  Headphones,
  Users,
  ArrowLeft,
  ArrowRight,
} from 'lucide-react';
import { requireAdmin } from '@/lib/auth/session';
import { getAdminOverview, getAdminRequests, getAdminWithdrawals } from '@/lib/data/admin';
import { StatCard } from '@/components/ui/stat-card';
import { StatusBadge } from '@/components/shared/status-badge';
import { formatNumber, type SupportedLocale } from '@/lib/utils/format';
import { routing } from '@/i18n/routing';

export const dynamic = 'force-dynamic';

export default async function AdminOverviewPage({
  params,
}: {
  params: { locale: string };
}) {
  const locale = routing.locales.includes(params.locale as 'ar' | 'en')
    ? (params.locale as 'ar' | 'en')
    : routing.defaultLocale;
  setRequestLocale(locale);
  await requireAdmin(locale);
  const t = await getTranslations('admin');
  const tc = await getTranslations('common');
  const td = await getTranslations('dashboard');
  const Arrow = locale === 'ar' ? ArrowLeft : ArrowRight;

  const [overview, requests, withdrawals] = await Promise.all([
    getAdminOverview(),
    getAdminRequests(),
    getAdminWithdrawals(),
  ]);

  const recentRequests = requests.filter((r) => r.status === 'pending').slice(0, 5);
  const recentWithdrawals = withdrawals
    .filter((w) => ['pending', 'approved', 'processing'].includes(w.status))
    .slice(0, 5);

  return (
    <div className="flex flex-col gap-6">
      <header>
        <h1 className="text-heading-1 text-foreground">{t('overview.title')}</h1>
        <p className="mt-1 text-small text-muted-foreground">{tc('dataInUsd')}</p>
      </header>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard icon={Inbox} label={t('overview.pendingRequests')} value={formatNumber(overview.pendingRequests, locale as SupportedLocale)} tone="primary" />
        <StatCard icon={BadgeCheck} label={t('overview.activeSubscriptions')} value={formatNumber(overview.activeSubscriptions, locale as SupportedLocale)} />
        <StatCard icon={HandCoins} label={t('overview.pendingWithdrawals')} value={formatNumber(overview.pendingWithdrawals, locale as SupportedLocale)} tone="primary" />
        <StatCard icon={Briefcase} label={t('overview.managedAccounts')} value={formatNumber(overview.managedAccounts, locale as SupportedLocale)} />
        <StatCard icon={Users} label={t('overview.clients')} value={formatNumber(overview.clients, locale as SupportedLocale)} />
        <StatCard icon={Star} label={t('overview.pendingReviews')} value={formatNumber(overview.pendingReviews, locale as SupportedLocale)} />
        <StatCard icon={Headphones} label={t('overview.openTickets')} value={formatNumber(overview.openTickets, locale as SupportedLocale)} />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <section className="rounded-2xl border border-white/[0.06] bg-card p-5">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-heading-3 text-foreground">{t('overview.recentRequests')}</h2>
            <Link href="/admin/requests" className="inline-flex items-center gap-1 text-small text-primary hover:underline">
              {tc('view')}
              <Arrow className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>
          {recentRequests.length === 0 ? (
            <p className="text-small text-muted-foreground">{t('requests.empty')}</p>
          ) : (
            <ul className="flex flex-col divide-y divide-white/[0.04]">
              {recentRequests.map((req) => (
                <li key={req.id} className="flex items-center justify-between gap-2 py-2.5">
                  <div className="min-w-0">
                    <p className="truncate text-small font-medium text-foreground">
                      {req.profiles?.full_name ?? req.user_id.slice(0, 8)}
                    </p>
                    <p dir="ltr" className="font-mono text-xs text-muted-foreground">
                      {req.request_number ?? req.id.slice(0, 8)}
                    </p>
                  </div>
                  <span className="text-small text-muted-foreground">
                    {req.management_plans?.name_ar ?? 'â€”'}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="rounded-2xl border border-white/[0.06] bg-card p-5">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-heading-3 text-foreground">{t('overview.recentWithdrawals')}</h2>
            <Link href="/admin/withdrawals" className="inline-flex items-center gap-1 text-small text-primary hover:underline">
              {tc('view')}
              <Arrow className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>
          {recentWithdrawals.length === 0 ? (
            <p className="text-small text-muted-foreground">{t('withdrawals.empty')}</p>
          ) : (
            <ul className="flex flex-col divide-y divide-white/[0.04]">
              {recentWithdrawals.map((wd) => (
                <li key={wd.id} className="flex items-center justify-between gap-2 py-2.5">
                  <div className="min-w-0">
                    <p dir="ltr" className="truncate font-mono text-small text-foreground">
                      {wd.request_number ?? wd.id.slice(0, 8)}
                    </p>
                    <p dir="ltr" className="text-xs text-muted-foreground">
                      ${formatNumber(wd.amount, locale as SupportedLocale)}
                    </p>
                  </div>
                  <StatusBadge
                    kind="withdrawal"
                    status={wd.status}
                    label={td(`withdrawals.statuses.${wd.status}`)}
                  />
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
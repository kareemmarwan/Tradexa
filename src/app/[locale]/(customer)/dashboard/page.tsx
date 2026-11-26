import { setRequestLocale } from 'next-intl/server';
import { getTranslations } from 'next-intl/server';
import {
  Wallet,
  LineChart,
  TrendingUp,
  Percent,
  Coins,
  HandCoins,
  ArrowUpRight,
  ArrowDownRight,
  Clock,
  Info,
  PlusCircle,
} from 'lucide-react';
import { Link } from '@/i18n/navigation';
import { requireUser } from '@/lib/auth/session';
import {
  getMySubscription,
  getMyTradingAccounts,
  getMyFinancialEntries,
  getMyWithdrawals,
  getMyNotifications,
  getMyTickets,
  getAccountSnapshots,
} from '@/lib/data/dashboard';
import { StatCard } from '@/components/ui/stat-card';
import { StatusBadge } from '@/components/shared/status-badge';
import { accountOverview } from '@/lib/finance';
import { formatNumber, formatDate, type SupportedLocale } from '@/lib/utils/format';
import { routing } from '@/i18n/routing';

export const dynamic = 'force-dynamic';

export default async function DashboardOverviewPage({
  params,
}: {
  params: { locale: string };
}) {
  const locale = routing.locales.includes(params.locale as 'ar' | 'en')
    ? (params.locale as 'ar' | 'en')
    : routing.defaultLocale;
  setRequestLocale(locale);
  await requireUser(locale);
  const t = await getTranslations('dashboard');
  const tc = await getTranslations('common');

  const [subscription, accounts, entries, withdrawals, notifications, tickets] = await Promise.all([
    getMySubscription(),
    getMyTradingAccounts(),
    getMyFinancialEntries(),
    getMyWithdrawals(),
    getMyNotifications(),
    getMyTickets(),
  ]);

  const managedAccount = accounts[0] ?? null;
  const [accountSnapshots] = managedAccount
    ? await Promise.all([getAccountSnapshots(managedAccount.id)])
    : [[]];

  const metrics = managedAccount ? accountOverview(entries, [], accountSnapshots) : null;

  const pendingWithdrawals = withdrawals.filter((w) =>
    ['pending', 'approved', 'processing'].includes(w.status)
  ).length;
  const openTickets = tickets.filter((tk) => tk.status !== 'closed').length;
  const unreadNotifications = notifications.filter((n) => !n.is_read).length;

  const money = (v: number | null | undefined) =>
    v === null || v === undefined
      ? tc('notAvailable')
      : `$${formatNumber(v, locale as SupportedLocale)}`;

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-heading-1 text-foreground">{t('overview.title')}</h1>
          <p className="mt-1 text-small text-muted-foreground">{tc('dataInUsd')}</p>
        </div>
        {subscription?.status === 'active' ? (
          <span className="text-small text-muted-foreground">
            {t('overview.activePlan')}:{' '}
            <span className="font-semibold text-foreground">
              {locale === 'ar' ? subscription.plan_name_ar : subscription.plan_name_en}
            </span>
          </span>
        ) : (
          <Link
            href="/dashboard/subscription"
            className="tap-target inline-flex h-10 items-center gap-2 rounded-xl bg-gradient-to-r from-[#C9A24B] to-[#E9C97D] px-4 text-small font-bold text-navy shadow-glow-sm transition-all hover:brightness-110"
          >
            <PlusCircle className="h-4 w-4" aria-hidden="true" />
            {t('overview.requestSubscription')}
          </Link>
        )}
      </header>

      {/* Subscription status */}
      <section className="flex flex-wrap items-center gap-3 rounded-2xl border border-white/[0.06] bg-card p-4">
        <span className="text-label text-muted-foreground">{t('overview.subscriptionStatus')}:</span>
        {subscription ? (
          <>
            <StatusBadge
              kind="subscription"
              status={subscription.status}
              label={t(`subscription.subStatuses.${subscription.status}`)}
            />
            <span className="text-small text-muted-foreground">
              {t('subscription.feeTerms')}:{' '}
              {locale === 'ar' ? subscription.fee_terms_ar : subscription.fee_terms_en || tc('notAvailable')}
            </span>
          </>
        ) : (
          <span className="text-small text-muted-foreground">{t('subscription.noSubscription')}</span>
        )}
      </section>

      {!managedAccount && (
        <div className="flex items-start gap-3 rounded-2xl border border-dashed border-border p-6">
          <Info className="mt-0.5 h-5 w-5 shrink-0 text-primary" aria-hidden="true" />
          <p className="text-body text-muted-foreground">{t('overview.noAccount')}</p>
        </div>
      )}

      {managedAccount && metrics && (
        <>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <StatCard
              icon={Wallet}
              label={t('overview.deposits')}
              value={money(metrics.deposits)}
              tone="neutral"
            />
            <StatCard
              icon={LineChart}
              label={t('overview.balance')}
              value={money(metrics.position.balance)}
              hint={
                metrics.position.snapshotDate
                  ? `${t('overview.latestSnapshot')}: ${formatDate(metrics.position.snapshotDate, locale)}`
                  : undefined
              }
            />
            <StatCard
              icon={TrendingUp}
              label={t('overview.equity')}
              value={money(metrics.position.equity)}
            />
            <StatCard
              icon={ArrowUpRight}
              label={t('overview.realizedPnl')}
              value={metrics.realizedPnl >= 0 ? `+$${formatNumber(metrics.realizedPnl, locale)}` : money(metrics.realizedPnl)}
              tone={metrics.realizedPnl > 0 ? 'positive' : metrics.realizedPnl < 0 ? 'negative' : 'neutral'}
            />
            <StatCard
              icon={Clock}
              label={t('overview.floatingPnl')}
              value={money(metrics.floatingPnl)}
              hint={
                metrics.floatingPnl !== null
                  ? undefined
                  : `${tc('notAvailable')} â€” ${tc('sourceManual')}`
              }
            />
            <StatCard
              icon={Percent}
              label={t('overview.fees')}
              value={money(metrics.totalFees)}
              hint={`${t('finance.entryTypeManagementFee')}: ${money(metrics.managementFees)} آ· ${t('finance.entryTypePerformanceFee')}: ${money(metrics.performanceFees)}`}
            />
            <StatCard
              icon={HandCoins}
              label={t('overview.withdrawals')}
              value={money(Math.abs(metrics.withdrawals))}
            />
            <StatCard
              icon={ArrowDownRight}
              label={t('overview.pendingWithdrawals')}
              value={String(pendingWithdrawals)}
            />
            <StatCard icon={Coins} label={t('overview.deposits')} value={money(metrics.deposits)} tone="primary" />
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <StatCard icon={HandCoins} label={t('overview.openTickets')} value={String(openTickets)} />
            <StatCard icon={Clock} label={t('overview.unreadNotifications')} value={String(unreadNotifications)} />
            <StatCard
              icon={Info}
              label={tc('lastUpdate')}
              value={
                metrics.position.snapshotDate
                  ? formatDate(metrics.position.snapshotDate, locale)
                  : tc('notAvailable')
              }
              hint={`${tc('dataSource')}: ${tc('sourceManual')}`}
            />
          </div>

          <p className="rounded-xl border border-white/[0.06] bg-muted/30 p-3 text-small text-muted-foreground">
            {t('overview.metricsDefinitions')}
          </p>
          <p className="text-small text-muted-foreground">{tc('manualDataNotice')}</p>
        </>
      )}
    </div>
  );
}
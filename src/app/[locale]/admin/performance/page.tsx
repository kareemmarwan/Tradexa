import { setRequestLocale, getTranslations } from 'next-intl/server';
import { requireAdmin } from '@/lib/auth/session';
import { getAdminAccounts, getAdminSnapshots, getAdminTrades } from '@/lib/data/admin';
import { SnapshotForm } from '@/components/admin/snapshot-form';
import { TradeForm } from '@/components/admin/trade-form';
import { formatDateTime, formatNumber } from '@/lib/utils/format';
import { routing } from '@/i18n/routing';

export const dynamic = 'force-dynamic';

export default async function AdminPerformancePage({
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

  const [accounts, snapshots, trades] = await Promise.all([
    getAdminAccounts(),
    getAdminSnapshots(),
    getAdminTrades(),
  ]);
  const accountLabel = (id: string): string => {
    const acc = accounts.find((a) => a.id === id);
    return acc ? `${acc.broker_name} (${acc.account_ref.slice(-4)})` : 'â€”';
  };
  const accountOptions = accounts.map((a) => ({
    id: a.id,
    label: `${a.broker_name} (${a.account_ref.slice(-4)})`,
  }));

  return (
    <div className="flex flex-col gap-8">
      <header>
        <h1 className="text-heading-1 text-foreground">{t('performance.title')}</h1>
      </header>

      <section className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-heading-3 text-foreground">{t('performance.snapshots')}</h2>
          <SnapshotForm accounts={accountOptions} />
        </div>
        {snapshots.length === 0 ? (
          <p className="text-small text-muted-foreground">â€”</p>
        ) : (
          <div className="overflow-x-auto rounded-2xl border border-white/[0.06] bg-card">
            <table className="w-full text-small">
              <thead>
                <tr className="border-b border-white/[0.06] text-label text-muted-foreground">
                  <th className="px-4 py-3 text-start">{t('performance.snapshotDate')}</th>
                  <th className="px-4 py-3 text-start">{t('accounts.title')}</th>
                  <th className="px-4 py-3 text-start">{t('performance.balance')}</th>
                  <th className="px-4 py-3 text-start">{t('performance.equity')}</th>
                  <th className="px-4 py-3 text-start">{t('performance.floatingPnl')}</th>
                  <th className="px-4 py-3 text-start">{t('performance.source')}</th>
                </tr>
              </thead>
              <tbody>
                {snapshots.map((snap) => (
                  <tr key={snap.id} className="border-b border-white/[0.03] last:border-0">
                    <td className="px-4 py-3 text-foreground">{formatDateTime(snap.snapshot_date, locale)}</td>
                    <td dir="ltr" className="px-4 py-3 text-muted-foreground">{accountLabel(snap.trading_account_id)}</td>
                    <td dir="ltr" className="px-4 py-3 font-mono tabular-nums text-foreground">${formatNumber(snap.balance, locale)}</td>
                    <td dir="ltr" className="px-4 py-3 font-mono tabular-nums text-foreground">
                      {snap.equity === null ? 'â€”' : `$${formatNumber(snap.equity, locale)}`}
                    </td>
                    <td
                      dir="ltr"
                      className={
                        snap.floating_pnl === null
                          ? 'px-4 py-3 font-mono tabular-nums text-muted-foreground'
                          : snap.floating_pnl >= 0
                            ? 'px-4 py-3 font-mono tabular-nums text-success'
                            : 'px-4 py-3 font-mono tabular-nums text-destructive'
                      }
                    >
                      {snap.floating_pnl === null ? 'â€”' : `$${formatNumber(snap.floating_pnl, locale)}`}
                    </td>
                    <td className="px-4 py-3 text-muted-foreground">{snap.source}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-heading-3 text-foreground">{t('performance.trades')}</h2>
          <TradeForm accounts={accountOptions} />
        </div>
        <p className="text-xs text-muted-foreground">{t('performance.tradesNote')}</p>
        {trades.length === 0 ? (
          <p className="text-small text-muted-foreground">â€”</p>
        ) : (
          <div className="overflow-x-auto rounded-2xl border border-white/[0.06] bg-card">
            <table className="w-full text-small">
              <thead>
                <tr className="border-b border-white/[0.06] text-label text-muted-foreground">
                  <th className="px-4 py-3 text-start">{t('accounts.title')}</th>
                  <th className="px-4 py-3 text-start">{t('performance.symbol')}</th>
                  <th className="px-4 py-3 text-start">{t('performance.side')}</th>
                  <th className="px-4 py-3 text-start">{t('performance.volume')}</th>
                  <th className="px-4 py-3 text-start">{t('performance.openedAt')}</th>
                  <th className="px-4 py-3 text-start">{t('performance.closedAt')}</th>
                  <th className="px-4 py-3 text-start">{t('performance.pnl')}</th>
                  <th className="px-4 py-3 text-start">{t('performance.commission')}</th>
                </tr>
              </thead>
              <tbody>
                {trades.map((trade) => (
                  <tr key={trade.id} className="border-b border-white/[0.03] last:border-0">
                    <td dir="ltr" className="px-4 py-3 text-muted-foreground">{accountLabel(trade.trading_account_id)}</td>
                    <td dir="ltr" className="px-4 py-3 font-mono text-foreground">{trade.symbol}</td>
                    <td className="px-4 py-3 text-foreground">{trade.side}</td>
                    <td dir="ltr" className="px-4 py-3 font-mono tabular-nums text-foreground">{trade.volume}</td>
                    <td className="px-4 py-3 text-muted-foreground">{formatDateTime(trade.opened_at, locale)}</td>
                    <td className="px-4 py-3 text-muted-foreground">{formatDateTime(trade.closed_at, locale)}</td>
                    <td
                      dir="ltr"
                      className={
                        trade.pnl >= 0
                          ? 'px-4 py-3 font-mono tabular-nums text-success'
                          : 'px-4 py-3 font-mono tabular-nums text-destructive'
                      }
                    >
                      ${formatNumber(trade.pnl, locale)}
                    </td>
                    <td dir="ltr" className="px-4 py-3 font-mono tabular-nums text-muted-foreground">
                      ${formatNumber(trade.commission, locale)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <p className="text-small text-muted-foreground">
        {tc('total')}: {snapshots.length} + {trades.length}
      </p>
    </div>
  );
}
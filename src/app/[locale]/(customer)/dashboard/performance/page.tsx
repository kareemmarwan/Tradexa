import { getTranslations as getServerTranslations, setRequestLocale } from 'next-intl/server';
import { Activity, Download, FileText } from 'lucide-react';
import { requireUser } from '@/lib/auth/session';
import {
  getMyTradingAccounts,
  getAccountSnapshots,
  getAccountTrades,
  getAccountReports,
} from '@/lib/data/dashboard';
import { EquityCurve, type CurvePoint } from '@/components/charts/equity-curve';
import { monthlySummaries, breakdownByInstrument, summarizeTrades } from '@/lib/finance';
import { formatNumber, formatDate, type SupportedLocale } from '@/lib/utils/format';
import { routing } from '@/i18n/routing';
import { cn } from '@/lib/utils/cn';

export const dynamic = 'force-dynamic';

interface SearchParams {
  account?: string;
  period?: string;
}

export default async function DashboardPerformancePage({
  params,
  searchParams,
}: {
  params: { locale: string };
  searchParams: SearchParams;
}) {
  const locale = routing.locales.includes(params.locale as 'ar' | 'en')
    ? (params.locale as 'ar' | 'en')
    : routing.defaultLocale;
  setRequestLocale(locale);
  await requireUser(locale);
  const t = await getServerTranslations('dashboard');
  const tc = await getServerTranslations('common');

  const accounts = await getMyTradingAccounts();
  if (accounts.length === 0) {
    return (
      <div className="flex flex-col gap-4">
        <h1 className="text-heading-1 text-foreground">{t('performance.title')}</h1>
        <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-border px-6 py-14 text-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/10 text-primary">
            <Activity className="h-7 w-7" aria-hidden="true" />
          </div>
          <p className="max-w-md text-sm text-muted-foreground">{t('accounts.empty')}</p>
        </div>
      </div>
    );
  }

  const selectedAccount =
    accounts.find((a) => a.id === searchParams.account) ?? accounts[0]!;
  const period = searchParams.period ?? '30';
  const fromDate =
    period === '90'
      ? new Date(Date.now() - 90 * 86400000).toISOString().slice(0, 10)
      : period === 'ytd'
        ? `${new Date().getFullYear()}-01-01`
        : period === 'all'
          ? undefined
          : new Date(Date.now() - 30 * 86400000).toISOString().slice(0, 10);

  const [snapshots, trades, reports] = await Promise.all([
    getAccountSnapshots(selectedAccount.id, fromDate),
    getAccountTrades(selectedAccount.id, fromDate),
    getAccountReports(selectedAccount.id),
  ]);

  const points: CurvePoint[] = snapshots.map((s) => ({
    date: s.snapshot_date,
    value: s.equity ?? s.balance,
  }));
  const months = monthlySummaries(snapshots);
  const byInstrument = breakdownByInstrument(trades);
  const tradeSummary = summarizeTrades(trades);

  const money = (v: number) => `$${formatNumber(v, locale as SupportedLocale)}`;

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-heading-1 text-foreground">{t('performance.title')}</h1>
          <p className="mt-1 text-small text-muted-foreground">{t('performance.subtitle')}</p>
        </div>
        <form className="flex flex-wrap gap-2" method="get">
          <select
            name="account"
            defaultValue={selectedAccount.id}
            aria-label={t('performance.accountFilter')}
            className="h-10 rounded-lg border border-border bg-card px-3 text-small text-foreground"
          >
            {accounts.map((a) => (
              <option key={a.id} value={a.id}>
                {a.broker_name} ({a.account_ref.slice(-4)})
              </option>
            ))}
          </select>
          <select
            name="period"
            defaultValue={period}
            aria-label={t('performance.periodFilter')}
            className="h-10 rounded-lg border border-border bg-card px-3 text-small text-foreground"
          >
            <option value="30">{t('performance.last30')}</option>
            <option value="90">{t('performance.last90')}</option>
            <option value="ytd">{t('performance.yearToDate')}</option>
            <option value="all">{t('performance.allTime')}</option>
          </select>
          <button
            type="submit"
            className="tap-target h-10 rounded-lg border border-border bg-card px-4 text-small font-medium text-foreground transition-colors hover:border-primary/40"
          >
            {tc('filter')}
          </button>
        </form>
      </header>

      <section>
        <h2 className="text-heading-3 mb-2 text-foreground">{t('performance.equityCurve')}</h2>
        <p className="mb-3 text-small text-muted-foreground">{t('performance.equityCurveNote')}</p>
        <EquityCurve points={points} locale={locale as SupportedLocale} />
      </section>

      {months.length > 0 && (
        <section>
          <h2 className="text-heading-3 mb-3 text-foreground">{t('performance.monthlySummary')}</h2>
          <div className="overflow-x-auto rounded-2xl border border-white/[0.06]">
            <table className="w-full min-w-[520px] text-start text-small">
              <thead className="bg-muted/40 text-label uppercase text-muted-foreground">
                <tr>
                  <th className="px-4 py-2.5 text-start">{t('performance.month')}</th>
                  <th className="px-4 py-2.5 text-start">{t('performance.startBalance')}</th>
                  <th className="px-4 py-2.5 text-start">{t('performance.endBalance')}</th>
                  <th className="px-4 py-2.5 text-start">{t('performance.change')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.04]">
                {[...months].reverse().map((m) => (
                  <tr key={m.month}>
                    <td className="px-4 py-2.5 font-medium text-foreground">{m.month}</td>
                    <td dir="ltr" className="px-4 py-2.5 font-mono tabular-nums text-foreground/80">
                      {m.startBalance === null ? tc('notAvailable') : money(m.startBalance)}
                    </td>
                    <td dir="ltr" className="px-4 py-2.5 font-mono tabular-nums text-foreground">
                      {money(m.endBalance)}
                    </td>
                    <td dir="ltr" className={cn('px-4 py-2.5 font-mono font-semibold tabular-nums',
                      Number.isNaN(m.change) ? 'text-muted-foreground' : m.change > 0 ? 'text-success' : m.change < 0 ? 'text-destructive' : 'text-foreground')}>
                      {Number.isNaN(m.change) ? tc('notAvailable') : money(m.change)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      <section>
        <h2 className="text-heading-3 mb-2 text-foreground">{t('performance.tradesTitle')}</h2>
        {trades.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-border p-6 text-center text-small text-muted-foreground">
            {t('performance.tradesEmpty')}
          </p>
        ) : (
          <>
            <p dir="ltr" className="mb-3 text-small text-muted-foreground">
              {t('performance.netPnl')}:{' '}
              <span className={cn('font-mono font-semibold', tradeSummary.realizedPnl >= 0 ? 'text-success' : 'text-destructive')}>
                {money(tradeSummary.realizedPnl)}
              </span>{' '}
              آ· {t('performance.trades')}: {tradeSummary.tradeCount}
            </p>
            <div className="overflow-x-auto rounded-2xl border border-white/[0.06]">
              <table className="w-full min-w-[720px] text-small">
                <thead className="bg-muted/40 text-label uppercase text-muted-foreground">
                  <tr>
                    <th className="px-4 py-2.5 text-start">{t('performance.symbol')}</th>
                    <th className="px-4 py-2.5 text-start">{t('performance.side')}</th>
                    <th className="px-4 py-2.5 text-start">{t('performance.volume')}</th>
                    <th className="px-4 py-2.5 text-start">{t('performance.closedAt')}</th>
                    <th className="px-4 py-2.5 text-start">{t('performance.netPnl')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.04]">
                  {trades.slice(0, 50).map((trade) => {
                    const net = trade.pnl - trade.commission - trade.swap;
                    return (
                      <tr key={trade.id}>
                        <td dir="ltr" className="px-4 py-2.5 font-mono text-foreground">{trade.symbol}</td>
                        <td className="px-4 py-2.5 text-foreground/80">
                          {trade.side === 'buy' ? t('performance.buy') : t('performance.sell')}
                        </td>
                        <td dir="ltr" className="px-4 py-2.5 font-mono text-foreground/80">{trade.volume}</td>
                        <td className="px-4 py-2.5 text-foreground/80">{formatDate(trade.closed_at, locale)}</td>
                        <td dir="ltr" className={cn('px-4 py-2.5 font-mono font-semibold tabular-nums', net >= 0 ? 'text-success' : 'text-destructive')}>
                          {money(net)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {byInstrument.length > 1 && (
              <div className="mt-4">
                <h3 className="text-heading-3 mb-2 text-foreground">{t('performance.instrumentBreakdown')}</h3>
                <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                  {byInstrument.map((row) => (
                    <div key={row.symbol} className="rounded-xl border border-white/[0.06] bg-card p-3">
                      <p dir="ltr" className="font-mono text-small font-semibold text-foreground">{row.symbol}</p>
                      <p className="mt-1 text-small text-muted-foreground">
                        {t('performance.trades')}: {row.tradeCount} آ·{' '}
                        <span dir="ltr" className={cn('font-mono font-semibold', row.netPnl >= 0 ? 'text-success' : 'text-destructive')}>
                          {money(row.netPnl)}
                        </span>
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </>
        )}
      </section>

      <section>
        <h2 className="text-heading-3 mb-2 text-foreground">{t('performance.reportsTitle')}</h2>
        {reports.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-border p-6 text-center text-small text-muted-foreground">
            {t('performance.reportsEmpty')}
          </p>
        ) : (
          <ul className="grid gap-2 sm:grid-cols-2">
            {reports.map((report) => (
              <li key={report.id} className="flex items-center justify-between gap-3 rounded-xl border border-white/[0.06] bg-card p-4">
                <div className="flex min-w-0 items-center gap-3">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                    <FileText className="h-4 w-4" aria-hidden="true" />
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-small font-semibold text-foreground">
                      {(locale === 'ar' ? report.title_ar : report.title_en) ||
                        `${report.period_start} â†’ ${report.period_end}`}
                    </p>
                    <p className="text-small text-muted-foreground">
                      {report.metrics && typeof report.metrics === 'object' && 'realized_pnl' in (report.metrics as object)
                        ? `${t('admin.reports.realizedPnl')}: ${money(Number((report.metrics as Record<string, unknown>).realized_pnl))}`
                        : report.period_type === 'weekly'
                          ? t('plans.reportsWeekly')
                          : t('plans.reportsMonthly')}
                    </p>
                  </div>
                </div>
                {report.file_path && (
                  <a
                    href={`/api/reports/${report.id}`}
                    className="tap-target inline-flex h-9 shrink-0 items-center gap-1.5 rounded-lg border border-border bg-card px-3 text-small font-medium text-foreground transition-colors hover:border-primary/40"
                  >
                    <Download className="h-3.5 w-3.5" aria-hidden="true" />
                    {t('performance.download')}
                  </a>
                )}
              </li>
            ))}
          </ul>
        )}
        <p className="mt-2 text-small text-muted-foreground">{t('performance.downloadNote')}</p>
      </section>

      <p className="text-small text-muted-foreground">{tc('manualDataNotice')}</p>
      <p className="text-small text-muted-foreground">{t('performance.insufficientData')}</p>
    </div>
  );
}
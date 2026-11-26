import { ArrowDown, ArrowUp, Wallet, LineChart, Percent, Receipt } from 'lucide-react';
import { getTranslations } from 'next-intl/server';
import { cn } from '@/lib/utils/cn';

/**
 * Static, clearly-labeled demo dashboard preview for the landing page.
 * No fabricated live-price tickers, no implied returns.
 */
export async function DashboardDemo() {
  const t = await getTranslations();
  const tc = await getTranslations('common');

  const metrics = [
    { icon: Wallet, label: t('home.demoMetric1'), value: '$10,000.00' },
    { icon: LineChart, label: t('home.demoMetric2'), value: '$10,412.35' },
    { icon: Percent, label: t('home.demoMetric3'), value: '+$412.35' },
    { icon: Receipt, label: t('home.demoMetric4'), value: '-$120.00' },
  ];

  // Small static demo curve — pure presentation, not real data.
  const curve = [41, 38, 42, 45, 44, 48, 52, 50, 55, 58, 56, 61, 59, 64, 62, 66];

  const withdrawRows = [
    { date: '05 Nov', status: 'completed', label: t('dashboard.withdrawals.statuses.completed') },
    { date: '28 Oct', status: 'processing', label: t('dashboard.withdrawals.statuses.processing') },
  ];

  return (
    <div className="relative mx-auto max-w-4xl overflow-hidden rounded-3xl border border-white/[0.08] bg-navy shadow-elevated-xl">
      {/* Demo badge */}
      <div className="flex items-center justify-between gap-3 border-b border-white/[0.06] px-5 py-3">
        <span className="inline-flex items-center gap-2 rounded-full bg-warning/15 px-3 py-1 text-label font-bold text-warning">
          <span className="h-2 w-2 rounded-full bg-warning" aria-hidden="true" />
          {t('home.demoBadge')}
        </span>
        <span className="text-label text-white/35">USD</span>
      </div>

      <div className="grid gap-4 p-5 sm:p-7 lg:grid-cols-5">
        {/* Metrics */}
        <div className="grid grid-cols-2 gap-3 lg:col-span-3">
          {metrics.map((metric) => (
            <div key={metric.label} className="metric-card">
              <div className="flex items-center gap-2 text-label text-white/45">
                <metric.icon className="h-4 w-4" aria-hidden="true" />
                <span className="truncate">{metric.label}</span>
              </div>
              <p dir="ltr" className="mt-2 font-mono text-lg font-bold text-white">
                {metric.value}
              </p>
            </div>
          ))}
        </div>

        {/* Curve */}
        <div className="rounded-xl border border-white/[0.06] bg-white/[0.02] p-4 lg:col-span-2">
          <p className="text-label text-white/45">{t('dashboard.performance.equityCurve')}</p>
          <svg viewBox="0 0 100 70" className="mt-3 h-28 w-full" aria-hidden="true">
            <polyline
              points={curve.map((v, i) => `${(i / (curve.length - 1)) * 100},${70 - v}`).join(' ')}
              fill="none"
              stroke="#C9A24B"
              strokeWidth="1.6"
              strokeLinecap="round"
            />
            <polyline
              points={`0,70 ${curve.map((v, i) => `${(i / (curve.length - 1)) * 100},${70 - v}`).join(' ')} 100,70`}
              fill="rgba(201,162,75,0.10)"
              stroke="none"
            />
          </svg>
          <p className="mt-2 text-small text-white/35">{t('home.demoBadge')}</p>
        </div>

        {/* Withdrawals mini-table */}
        <div className="rounded-xl border border-white/[0.06] bg-white/[0.02] p-4 lg:col-span-5">
          <p className="text-label text-white/45">{t('home.demoWithdrawals')}</p>
          <ul className="mt-3 divide-y divide-white/[0.05]">
            {withdrawRows.map((row) => (
              <li key={row.date} className="flex items-center justify-between py-2 text-small">
                <span className="text-white/55">{row.date}</span>
                <span
                  className={cn(
                    'rounded-full px-2.5 py-1 text-label',
                    row.status === 'completed'
                      ? 'bg-success/10 text-success'
                      : 'bg-warning/15 text-warning'
                  )}
                >
                  {row.status === 'completed' ? (
                    <ArrowDown className="inline h-3 w-3" aria-hidden="true" />
                  ) : (
                    <ArrowUp className="inline h-3 w-3" aria-hidden="true" />
                  )}{' '}
                  {row.label}
                </span>
              </li>
            ))}
          </ul>
          <p className="mt-3 text-small text-white/35">{tc('dataInUsd')}</p>
        </div>
      </div>
    </div>
  );
}

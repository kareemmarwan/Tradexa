import { setRequestLocale } from 'next-intl/server';
import { getTranslations } from 'next-intl/server';
import { HandCoins, Info } from 'lucide-react';
import { requireUser } from '@/lib/auth/session';
import { getMyTradingAccounts, getMyWithdrawals } from '@/lib/data/dashboard';
import { StatusBadge } from '@/components/shared/status-badge';
import { WithdrawalForm, CancelWithdrawalButton } from '@/components/dashboard/withdrawal-form';
import { maskAccountRef, clientCanCancelWithdrawal } from '@/lib/finance';
import { formatNumber, formatDateTime, type SupportedLocale } from '@/lib/utils/format';
import { routing } from '@/i18n/routing';

export const dynamic = 'force-dynamic';

export default async function DashboardWithdrawalsPage({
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

  const [accounts, withdrawals] = await Promise.all([
    getMyTradingAccounts(),
    getMyWithdrawals(),
  ]);

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-heading-1 text-foreground">{t('withdrawals.title')}</h1>
          <p className="mt-1 text-small text-muted-foreground">{t('withdrawals.subtitle')}</p>
        </div>
        <WithdrawalForm accounts={accounts.filter((a) => a.status !== 'closed')} />
      </header>

      <div className="flex items-start gap-2 rounded-xl border border-white/[0.06] bg-muted/30 p-3">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
        <p className="text-small text-muted-foreground">{t('withdrawals.submitNote')}</p>
      </div>

      {withdrawals.length === 0 ? (
        <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-border px-6 py-14 text-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/10 text-primary">
            <HandCoins className="h-7 w-7" aria-hidden="true" />
          </div>
          <p className="max-w-md text-sm text-muted-foreground">{t('withdrawals.empty')}</p>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-white/[0.06]">
          <table className="w-full min-w-[760px] text-small">
            <thead className="bg-muted/40 text-label uppercase text-muted-foreground">
              <tr>
                <th className="px-4 py-2.5 text-start">{tc('number')}</th>
                <th className="px-4 py-2.5 text-start">{tc('date')}</th>
                <th className="px-4 py-2.5 text-start">{tc('account')}</th>
                <th className="px-4 py-2.5 text-end">{tc('amount')}</th>
                <th className="px-4 py-2.5 text-start">{tc('status')}</th>
                <th className="px-4 py-2.5 text-start">{t('withdrawals.completionRef')}</th>
                <th className="px-4 py-2.5 text-end">{tc('actions')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.04]">
              {withdrawals.map((wd) => (
                <tr key={wd.id}>
                  <td dir="ltr" className="whitespace-nowrap px-4 py-2.5 font-mono text-foreground">
                    {wd.request_number ?? 'â€”'}
                  </td>
                  <td className="whitespace-nowrap px-4 py-2.5 text-foreground/80">
                    {formatDateTime(wd.created_at, locale)}
                  </td>
                  <td dir="ltr" className="px-4 py-2.5 text-foreground/70">
                    {wd.trading_accounts
                      ? `${wd.trading_accounts.broker_name} آ· ${maskAccountRef(wd.trading_accounts.account_ref)}`
                      : 'â€”'}
                  </td>
                  <td dir="ltr" className="whitespace-nowrap px-4 py-2.5 text-end font-mono font-semibold tabular-nums text-foreground">
                    ${formatNumber(wd.amount, locale as SupportedLocale)}
                  </td>
                  <td className="px-4 py-2.5">
                    <StatusBadge
                      kind="withdrawal"
                      status={wd.status}
                      label={t(`withdrawals.statuses.${wd.status}`)}
                    />
                    {wd.status_reason && (
                      <p className="mt-1 max-w-[200px] text-xs text-muted-foreground">
                        {wd.status_reason}
                      </p>
                    )}
                  </td>
                  <td dir="ltr" className="max-w-[140px] truncate px-4 py-2.5 font-mono text-foreground/70">
                    {wd.completion_ref ?? 'â€”'}
                  </td>
                  <td className="px-4 py-2.5 text-end">
                    <CancelWithdrawalButton
                      id={wd.id}
                      disabled={!clientCanCancelWithdrawal(wd.status)}
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <p className="text-small text-muted-foreground">{t('withdrawals.cancelNote')}</p>
      <p className="text-small text-muted-foreground">{tc('dataInUsd')}</p>
    </div>
  );
}
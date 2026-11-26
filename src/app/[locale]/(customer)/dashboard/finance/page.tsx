import { setRequestLocale } from 'next-intl/server';
import { getTranslations } from 'next-intl/server';
import { Wallet, Lock } from 'lucide-react';
import { requireUser } from '@/lib/auth/session';
import { getMyFinancialEntries, getMyTradingAccounts } from '@/lib/data/dashboard';
import { formatNumber, formatDateTime, type SupportedLocale } from '@/lib/utils/format';
import { routing } from '@/i18n/routing';
import { cn } from '@/lib/utils/cn';

export const dynamic = 'force-dynamic';

export default async function DashboardFinancePage({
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

  const [entries, accounts] = await Promise.all([getMyFinancialEntries(), getMyTradingAccounts()]);
  const accountMap = new Map(accounts.map((a) => [a.id, a]));

  if (entries.length === 0) {
    return (
      <div className="flex flex-col gap-4">
        <h1 className="text-heading-1 text-foreground">{t('finance.title')}</h1>
        <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-border px-6 py-14 text-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/10 text-primary">
            <Wallet className="h-7 w-7" aria-hidden="true" />
          </div>
          <p className="max-w-md text-sm text-muted-foreground">{t('finance.empty')}</p>
        </div>
      </div>
    );
  }

  const typeLabel: Record<string, string> = {
    deposit: t('finance.entryTypeDeposit'),
    withdrawal: t('finance.entryTypeWithdrawal'),
    management_fee: t('finance.entryTypeManagementFee'),
    performance_fee: t('finance.entryTypePerformanceFee'),
    subscription_fee: t('finance.entryTypeSubscriptionFee'),
    adjustment_credit: t('finance.entryTypeAdjustmentCredit'),
    adjustment_debit: t('finance.entryTypeAdjustmentDebit'),
    trade_result: t('finance.entryTypeTradeResult'),
  };

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-heading-1 text-foreground">{t('finance.title')}</h1>
          <p className="mt-1 text-small text-muted-foreground">{t('finance.subtitle')}</p>
        </div>
        <span className="inline-flex items-center gap-2 rounded-full border border-primary/25 bg-primary/[0.06] px-3 py-1.5 text-label font-semibold text-primary">
          <Lock className="h-3.5 w-3.5" aria-hidden="true" />
          {t('finance.ledgerNote')}
        </span>
      </header>

      <div className="overflow-x-auto rounded-2xl border border-white/[0.06]">
        <table className="w-full min-w-[680px] text-small">
          <thead className="bg-muted/40 text-label uppercase text-muted-foreground">
            <tr>
              <th className="px-4 py-2.5 text-start">{t('finance.postedAt')}</th>
              <th className="px-4 py-2.5 text-start">{tc('type')}</th>
              <th className="px-4 py-2.5 text-start">{tc('account')}</th>
              <th className="px-4 py-2.5 text-start">{tc('reference')}</th>
              <th className="px-4 py-2.5 text-end">{tc('amount')}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/[0.04]">
            {entries.map((entry) => {
              const account = entry.trading_account_id
                ? accountMap.get(entry.trading_account_id)
                : null;
              const isCredit = entry.direction === 'credit';
              return (
                <tr key={entry.id} className={cn(entry.related_entry_id && 'opacity-70')}>
                  <td className="whitespace-nowrap px-4 py-2.5 text-foreground/80">
                    {formatDateTime(entry.posted_at, locale)}
                  </td>
                  <td className="px-4 py-2.5 font-medium text-foreground">
                    {typeLabel[entry.type] ?? entry.type}
                    {entry.related_entry_id && (
                      <span className="ms-1 text-label text-muted-foreground">
                        ({t('finance.reversalOf')})
                      </span>
                    )}
                  </td>
                  <td dir="ltr" className="px-4 py-2.5 text-foreground/70">
                    {account ? `${account.broker_name} آ· ${account.account_ref.slice(-4)}` : 'â€”'}
                  </td>
                  <td dir="ltr" className="max-w-[160px] truncate px-4 py-2.5 font-mono text-foreground/70">
                    {entry.reference ?? 'â€”'}
                  </td>
                  <td
                    dir="ltr"
                    className={cn(
                      'whitespace-nowrap px-4 py-2.5 text-end font-mono font-semibold tabular-nums',
                      isCredit ? 'text-success' : 'text-destructive'
                    )}
                  >
                    {isCredit ? '+' : 'âˆ’'}${formatNumber(entry.amount, locale as SupportedLocale)}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <p className="text-small text-muted-foreground">{t('finance.ledgerNote')}</p>
      <p className="text-small text-muted-foreground">{tc('dataInUsd')}</p>
    </div>
  );
}
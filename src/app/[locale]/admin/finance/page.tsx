import { setRequestLocale, getTranslations } from 'next-intl/server';
import { Wallet } from 'lucide-react';
import { requireAdmin } from '@/lib/auth/session';
import { getAdminAccounts, getAdminClients, getAdminEntries } from '@/lib/data/admin';
import { FinanceEntryForm } from '@/components/admin/finance-entry-form';
import { PromptActionButton } from '@/components/admin/action-button';
import { formatDateTime, formatNumber } from '@/lib/utils/format';
import { routing } from '@/i18n/routing';

export const dynamic = 'force-dynamic';

export default async function AdminFinancePage({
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
  const td = await getTranslations('dashboard');
  const tc = await getTranslations('common');

  const [entries, clients, accounts] = await Promise.all([
    getAdminEntries(),
    getAdminClients(),
    getAdminAccounts(),
  ]);
  const accountLabel = (id: string | null): string => {
    if (!id) return 'â€”';
    const acc = accounts.find((a) => a.id === id);
    return acc ? `${acc.broker_name} (${acc.account_ref.slice(-4)})` : 'â€”';
  };
  function entryLabel(type: string): string {
    return td(`finance.entryType${type.split('_').map((p) => p[0]?.toUpperCase() + p.slice(1)).join('')}`);
  }

  return (
    <div className="flex flex-col gap-6">
      <header>
        <h1 className="text-heading-1 text-foreground">{t('finance.title')}</h1>
        <p className="mt-1 text-small text-muted-foreground">{t('finance.immutable')}</p>
      </header>

      <FinanceEntryForm
        clients={clients.map((c) => ({ id: c.id, label: c.full_name || c.email || c.id.slice(0, 8) }))}
        accounts={accounts.map((a) => ({ id: a.id, label: `${a.broker_name} (${a.account_ref.slice(-4)})` }))}
      />

      {entries.length === 0 ? (
        <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-border px-6 py-14 text-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/10 text-primary">
            <Wallet className="h-7 w-7" aria-hidden="true" />
          </div>
          <p className="text-sm text-muted-foreground">â€”</p>
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          {entries.map((entry) => (
            <article key={entry.id} className="rounded-2xl border border-white/[0.06] bg-card p-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-body font-semibold text-foreground">
                    {entryLabel(entry.type)}
                    {entry.related_entry_id && (
                      <span className="ms-2 rounded-full border border-warning/30 bg-warning/10 px-2 py-0.5 text-label text-warning-foreground">
                        {t('finance.reversal')}
                      </span>
                    )}
                  </p>
                  <p className="text-small text-muted-foreground">
                    {entry.profiles?.full_name || entry.user_id.slice(0, 8)}
                    {' آ· '}
                    <span dir="ltr">{accountLabel(entry.trading_account_id)}</span>
                    {' آ· '}
                    {formatDateTime(entry.posted_at, locale)}
                  </p>
                </div>
                <p
                  dir="ltr"
                  className={
                    entry.direction === 'credit'
                      ? 'font-mono text-body font-bold text-success'
                      : 'font-mono text-body font-bold text-destructive'
                  }
                >
                  {entry.direction === 'credit' ? '+' : 'âˆ’'}${formatNumber(entry.amount, locale)}
                </p>
              </div>

              <dl className="mt-3 grid gap-3 text-small sm:grid-cols-2">
                <div>
                  <dt className="text-label text-muted-foreground">{t('finance.direction')}</dt>
                  <dd className="text-foreground">{tc(entry.direction)}</dd>
                </div>
                <div>
                  <dt className="text-label text-muted-foreground">{t('finance.reference')}</dt>
                  <dd dir="ltr" className="text-foreground">{entry.reference || 'â€”'}</dd>
                </div>
              </dl>

              {entry.notes && (
                <p className="mt-3 rounded-lg bg-muted/40 p-3 text-small text-muted-foreground">{entry.notes}</p>
              )}

              {!entry.related_entry_id && (
                <div className="mt-4 border-t border-white/[0.06] pt-3">
                  <PromptActionButton
                    endpoint="/api/admin/finance"
                    buildBody={(notes) => ({
                      originalEntryId: entry.id,
                      notes: notes || undefined,
                    })}
                    label={t('finance.reversalOf')}
                    promptLabel={t('finance.notes')}
                    tone="warning"
                  />
                </div>
              )}
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
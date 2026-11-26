import { setRequestLocale, getTranslations } from 'next-intl/server';
import { HandCoins } from 'lucide-react';
import { requireAdmin } from '@/lib/auth/session';
import { getAdminWithdrawals } from '@/lib/data/admin';
import { StatusBadge } from '@/components/shared/status-badge';
import { ActionButton, PromptActionButton } from '@/components/admin/action-button';
import { formatDateTime, formatNumber } from '@/lib/utils/format';
import { routing } from '@/i18n/routing';

export const dynamic = 'force-dynamic';

export default async function AdminWithdrawalsPage({
  params,
}: {
  params: { locale: string };
}) {
  const locale = routing.locales.includes(params.locale as 'ar' | 'en')
    ? (params.locale as 'ar' | 'en')
    : routing.defaultLocale;
  setRequestLocale(locale);
  await requireAdmin(locale);
  const t = await getTranslations('withdrawalsAdmin');
  const ts = await getTranslations('status');

  const withdrawals = await getAdminWithdrawals();

  return (
    <div className="flex flex-col gap-6">
      <header>
        <h1 className="text-heading-1 text-foreground">{t('title')}</h1>
        <p className="mt-1 text-small text-muted-foreground">{t('transitionNote')}</p>
      </header>

      {withdrawals.length === 0 ? (
        <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-border px-6 py-14 text-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/10 text-primary">
            <HandCoins className="h-7 w-7" aria-hidden="true" />
          </div>
          <p className="text-sm text-muted-foreground">{t('empty')}</p>
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          {withdrawals.map((wd) => (
            <article key={wd.id} className="rounded-2xl border border-white/[0.06] bg-card p-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p dir="ltr" className="font-mono text-body font-bold text-foreground">
                    ${formatNumber(wd.amount, locale)}{' '}
                    <span className="text-small font-normal text-muted-foreground">{wd.currency}</span>
                  </p>
                  <p className="text-small text-muted-foreground">
                    {wd.request_number || wd.id.slice(0, 8)}
                    {' آ· '}
                    {wd.trading_accounts
                      ? `${wd.trading_accounts.broker_name} (${wd.trading_accounts.account_ref.slice(-4)})`
                      : 'â€”'}
                    {' آ· '}
                    {formatDateTime(wd.created_at, locale)}
                  </p>
                </div>
                <StatusBadge kind="withdrawal" status={wd.status} label={ts(`withdrawal.${wd.status}`)} />
              </div>

              {wd.destination_details && (
                <p dir="ltr" className="mt-3 break-all rounded-lg bg-muted/40 p-3 font-mono text-small text-foreground">
                  {wd.destination_details}
                </p>
              )}

              {(wd.client_notes || wd.status_reason) && (
                <dl className="mt-3 grid gap-3 text-small sm:grid-cols-2">
                  {wd.client_notes && (
                    <div>
                      <dt className="text-label text-muted-foreground">client notes</dt>
                      <dd className="text-foreground">{wd.client_notes}</dd>
                    </div>
                  )}
                  {wd.status_reason && (
                    <div>
                      <dt className="text-label text-muted-foreground">reason</dt>
                      <dd className="text-foreground">{wd.status_reason}</dd>
                    </div>
                  )}
                </dl>
              )}

              <div className="mt-4 flex flex-wrap gap-2 border-t border-white/[0.06] pt-4">
                <ActionButton
                  endpoint={`/api/admin/withdrawals/${wd.id}`}
                  body={{ action: 'approve' }}
                  label={t('approve')}
                  tone="success"
                  disabled={wd.status !== 'pending'}
                />
                <PromptActionButton
                  endpoint={`/api/admin/withdrawals/${wd.id}`}
                  buildBody={(value) => ({ action: 'reject', statusReason: value })}
                  label={t('reject')}
                  promptLabel={t('rejectReason')}
                  tone="danger"
                  disabled={wd.status !== 'pending'}
                  required
                />
                <ActionButton
                  endpoint={`/api/admin/withdrawals/${wd.id}`}
                  body={{ action: 'processing' }}
                  label={t('startProcessing')}
                  tone="warning"
                  disabled={wd.status !== 'approved'}
                />
                <PromptActionButton
                  endpoint={`/api/admin/withdrawals/${wd.id}`}
                  buildBody={(value) => ({ action: 'complete', completionRef: value })}
                  label={t('markCompleted')}
                  promptLabel={t('completionRefLabel')}
                  tone="neutral"
                  disabled={wd.status !== 'processing'}
                  required
                />
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
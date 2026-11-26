import { setRequestLocale } from 'next-intl/server';
import { getTranslations } from 'next-intl/server';
import { Inbox } from 'lucide-react';
import { requireAdmin } from '@/lib/auth/session';
import { getAdminRequests } from '@/lib/data/admin';
import { StatusBadge } from '@/components/shared/status-badge';
import { PromptActionButton } from '@/components/admin/action-button';
import { formatNumber, formatDateTime } from '@/lib/utils/format';
import { routing } from '@/i18n/routing';

export const dynamic = 'force-dynamic';

export default async function AdminRequestsPage({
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

  const requests = await getAdminRequests();

  return (
    <div className="flex flex-col gap-6">
      <header>
        <h1 className="text-heading-1 text-foreground">{t('requests.title')}</h1>
      </header>

      {requests.length === 0 ? (
        <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-border px-6 py-14 text-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/10 text-primary">
            <Inbox className="h-7 w-7" aria-hidden="true" />
          </div>
          <p className="text-sm text-muted-foreground">{t('requests.empty')}</p>
        </div>
      ) : (
        <div className="flex flex-col gap-4">
          {requests.map((req) => (
            <article key={req.id} className="rounded-2xl border border-white/[0.06] bg-card p-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-body font-semibold text-foreground">
                    {req.profiles?.full_name ?? req.user_id.slice(0, 8)}
                  </p>
                  <p dir="ltr" className="font-mono text-small text-muted-foreground">
                    {req.request_number ?? req.id.slice(0, 8)} آ·{' '}
                    {formatDateTime(req.created_at, locale)}
                  </p>
                </div>
                <StatusBadge
                  kind="subscriptionRequest"
                  status={req.status}
                  label={td(`subscription.statuses.${req.status}`)}
                />
              </div>

              <dl className="mt-4 grid gap-3 text-small sm:grid-cols-2 lg:grid-cols-4">
                <div>
                  <dt className="text-label text-muted-foreground">{tc('plan')}</dt>
                  <dd className="font-medium text-foreground">
                    {locale === 'ar' ? req.management_plans?.name_ar : req.management_plans?.name_en}
                  </dd>
                </div>
                <div>
                  <dt className="text-label text-muted-foreground">{td('subscription.requestedCapital')}</dt>
                  <dd dir="ltr" className="font-mono text-foreground">
                    {req.requested_capital === null ? 'â€”' : `$${formatNumber(req.requested_capital, locale)}`}
                  </dd>
                </div>
                <div>
                  <dt className="text-label text-muted-foreground">{td('subscription.brokerName')}</dt>
                  <dd dir="ltr" className="text-foreground">{req.broker_name ?? 'â€”'}</dd>
                </div>
                <div>
                  <dt className="text-label text-muted-foreground">{td('subscription.platform')}</dt>
                  <dd dir="ltr" className="text-foreground">{req.account_platform ?? 'â€”'}</dd>
                </div>
                <div>
                  <dt className="text-label text-muted-foreground">{td('subscription.contactPhone')}</dt>
                  <dd dir="ltr" className="text-foreground">{req.contact_phone ?? 'â€”'}</dd>
                </div>
                <div>
                  <dt className="text-label text-muted-foreground">{td('subscription.contactWhatsapp')}</dt>
                  <dd dir="ltr" className="text-foreground">{req.contact_whatsapp ?? 'â€”'}</dd>
                </div>
                <div className="sm:col-span-2">
                  <dt className="text-label text-muted-foreground">{td('subscription.notes')}</dt>
                  <dd className="text-foreground/80">{req.notes ?? 'â€”'}</dd>
                </div>
              </dl>

              {req.status_reason && (
                <p className="mt-3 rounded-lg bg-muted/40 p-3 text-small text-muted-foreground">
                  {req.status_reason}
                </p>
              )}

              {req.status === 'pending' || req.status === 'needs_info' ? (
                <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-white/[0.06] pt-4">
                  <span className="text-small text-muted-foreground">{t('requests.approveNote')}</span>
                  <PromptActionButton
                    endpoint={`/api/admin/requests/${req.id}`}
                    buildBody={(value) => ({ decision: 'approve', feeTermsAr: value })}
                    label={t('requests.approve')}
                    promptLabel={t('requests.feeTermsAr')}
                    tone="success"
                  />
                  <PromptActionButton
                    endpoint={`/api/admin/requests/${req.id}`}
                    buildBody={(value) => ({ decision: 'needs_info', statusReason: value })}
                    label={t('requests.needInfo')}
                    promptLabel={t('requests.infoMessage')}
                    tone="warning"
                    required
                  />
                  <PromptActionButton
                    endpoint={`/api/admin/requests/${req.id}`}
                    buildBody={(value) => ({ decision: 'reject', statusReason: value })}
                    label={t('requests.reject')}
                    promptLabel={t('requests.rejectReason')}
                    tone="danger"
                    required
                  />
                </div>
              ) : (
                <p className="mt-3 text-small text-muted-foreground">
                  {t('requests.reviewedAt')}:{' '}
                  {req.reviewed_at ? formatDateTime(req.reviewed_at, locale) : 'â€”'}
                </p>
              )}
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
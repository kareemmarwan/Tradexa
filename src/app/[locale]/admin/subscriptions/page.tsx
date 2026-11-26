import { setRequestLocale } from 'next-intl/server';
import { getTranslations } from 'next-intl/server';
import { BadgeCheck } from 'lucide-react';
import { requireAdmin } from '@/lib/auth/session';
import { getAdminSubscriptions, getAdminAccounts } from '@/lib/data/admin';
import { StatusBadge } from '@/components/shared/status-badge';
import { ActionButton } from '@/components/admin/action-button';
import { formatNumber, formatDate } from '@/lib/utils/format';
import { routing } from '@/i18n/routing';

export const dynamic = 'force-dynamic';

export default async function AdminSubscriptionsPage({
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

  const [subscriptions, accounts] = await Promise.all([
    getAdminSubscriptions(),
    getAdminAccounts(),
  ]);
  const accountCount = new Map<string, number>();
  for (const acc of accounts) {
    accountCount.set(acc.user_id, (accountCount.get(acc.user_id) ?? 0) + 1);
  }

  return (
    <div className="flex flex-col gap-6">
      <header>
        <h1 className="text-heading-1 text-foreground">{t('subscriptions.title')}</h1>
      </header>

      {subscriptions.length === 0 ? (
        <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-border px-6 py-14 text-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/10 text-primary">
            <BadgeCheck className="h-7 w-7" aria-hidden="true" />
          </div>
          <p className="text-sm text-muted-foreground">{t('subscriptions.empty')}</p>
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          {subscriptions.map((sub) => (
            <article key={sub.id} className="rounded-2xl border border-white/[0.06] bg-card p-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-body font-semibold text-foreground">
                    {locale === 'ar' ? sub.plan_name_ar : sub.plan_name_en}
                  </p>
                  <p className="font-mono text-small text-muted-foreground">
                    {sub.user_id.slice(0, 8)} آ· {sub.request_id ? t('subscriptions.createdFrom') : 'â€”'}
                  </p>
                </div>
                <StatusBadge
                  kind="subscription"
                  status={sub.status}
                  label={td(`subscription.subStatuses.${sub.status}`)}
                />
              </div>

              <dl className="mt-3 grid gap-3 text-small sm:grid-cols-2 lg:grid-cols-4">
                <div>
                  <dt className="text-label text-muted-foreground">{t('subscriptions.feeSnapshot')}</dt>
                  <dd dir="ltr" className="text-foreground">
                    {sub.fee_mode}
                    {sub.management_fee_amount !== null ? ` آ· $${formatNumber(sub.management_fee_amount, locale)}` : ''}
                    {sub.performance_fee_pct !== null ? ` آ· ${sub.performance_fee_pct}%` : ''}
                  </dd>
                </div>
                <div>
                  <dt className="text-label text-muted-foreground">{td('subscription.agreedCapital')}</dt>
                  <dd dir="ltr" className="text-foreground">
                    {sub.agreed_capital === null ? 'â€”' : `$${formatNumber(sub.agreed_capital, locale)}`}
                  </dd>
                </div>
                <div>
                  <dt className="text-label text-muted-foreground">{td('subscription.startDate')}</dt>
                  <dd className="text-foreground">
                    {sub.start_date ? formatDate(sub.start_date, locale) : 'â€”'}
                  </dd>
                </div>
                <div>
                  <dt className="text-label text-muted-foreground">{t('nav.accounts')}</dt>
                  <dd className="text-foreground">{accountCount.get(sub.user_id) ?? 0}</dd>
                </div>
              </dl>

              <div className="mt-4 flex flex-wrap gap-2 border-t border-white/[0.06] pt-4">
                <ActionButton
                  endpoint={`/api/admin/subscriptions/${sub.id}`}
                  body={{ action: 'activate' }}
                  label={t('subscriptions.activate')}
                  tone="success"
                  disabled={sub.status !== 'pending' && sub.status !== 'paused'}
                />
                <ActionButton
                  endpoint={`/api/admin/subscriptions/${sub.id}`}
                  body={{ action: 'pause' }}
                  label={t('subscriptions.pause')}
                  tone="warning"
                  disabled={sub.status !== 'active'}
                />
                <ActionButton
                  endpoint={`/api/admin/subscriptions/${sub.id}`}
                  body={{ action: 'resume' }}
                  label={t('subscriptions.resume')}
                  tone="neutral"
                  disabled={sub.status !== 'paused'}
                />
                <ActionButton
                  endpoint={`/api/admin/subscriptions/${sub.id}`}
                  body={{ action: 'end' }}
                  label={t('subscriptions.end')}
                  tone="danger"
                  disabled={!['active', 'paused', 'pending'].includes(sub.status)}
                />
              </div>
              {sub.fee_terms_ar && (
                <p className="mt-3 rounded-lg bg-muted/40 p-3 text-small text-muted-foreground">
                  {sub.fee_terms_ar}
                </p>
              )}
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
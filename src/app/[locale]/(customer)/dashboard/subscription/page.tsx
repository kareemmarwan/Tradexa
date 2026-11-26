import { setRequestLocale } from 'next-intl/server';
import { getTranslations } from 'next-intl/server';
import { createPublicClient } from '@/lib/supabase/server';
import { unstable_cache } from 'next/cache';
import type { ManagementPlan } from '@/types/database';
import { requireUser } from '@/lib/auth/session';
import {
  getMySubscription,
  getMySubscriptions,
  getMySubscriptionRequests,
} from '@/lib/data/dashboard';
import { StatusBadge } from '@/components/shared/status-badge';
import { SubscriptionRequestForm, CancelRequestButton } from '@/components/dashboard/subscription-form';
import { formatNumber, formatDate, type SupportedLocale } from '@/lib/utils/format';
import { routing } from '@/i18n/routing';

export const dynamic = 'force-dynamic';

const getPlansForRequest = unstable_cache(
  async (): Promise<ManagementPlan[]> => {
    const supabase = createPublicClient();
    const { data } = await supabase
      .from('management_plans')
      .select('*')
      .eq('is_active', true)
      .order('sort_order');
    return data ?? [];
  },
  ['active-plans-request-v1'],
  { revalidate: 60 }
);

export default async function DashboardSubscriptionPage({
  params,
}: {
  params: { locale: string };
}) {
  const locale = routing.locales.includes(params.locale as 'ar' | 'en')
    ? (params.locale as 'ar' | 'en')
    : routing.defaultLocale;
  setRequestLocale(locale);
  const user = await requireUser(locale);
  const t = await getTranslations('dashboard');
  const tc = await getTranslations('common');
  const tp = await getTranslations('plans');

  const [subscription, , requests, plans] = await Promise.all([
    getMySubscription(),
    getMySubscriptions(),
    getMySubscriptionRequests(),
    getPlansForRequest(),
  ]);

  const money = (v: number | null | undefined) =>
    v === null || v === undefined
      ? tp('feeContact')
      : `$${formatNumber(v, locale as SupportedLocale)}`;

  const FEE_KEY: Record<string, string> = {
    fixed_monthly: 'feeModeFixed',
    performance: 'feeModePerformance',
    hybrid: 'feeModeHybrid',
    custom: 'feeModeCustom',
  };

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-heading-1 text-foreground">{t('subscription.title')}</h1>
          <p className="mt-1 text-small text-muted-foreground">{t('subscription.subtitle')}</p>
        </div>
        {!subscription && (
          <SubscriptionRequestForm
            plans={plans}
            defaultPlanId={plans[0]?.id}
            defaultPhone={user.profile?.phone ?? ''}
          />
        )}
      </header>

      {/* Current subscription */}
      {subscription ? (
        <section className="rounded-2xl border border-white/[0.06] bg-card p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-heading-3 text-foreground">
              {locale === 'ar' ? subscription.plan_name_ar : subscription.plan_name_en}
            </h2>
            <StatusBadge
              kind="subscription"
              status={subscription.status}
              label={t(`subscription.subStatuses.${subscription.status}`)}
            />
          </div>

          <dl className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <div>
              <dt className="text-label text-muted-foreground">{t('subscription.feeMode')}</dt>
              <dd className="text-small font-medium text-foreground">
                {tp(FEE_KEY[subscription.fee_mode] ?? 'feeModeCustom')}
              </dd>
            </div>
            <div>
              <dt className="text-label text-muted-foreground">{t('subscription.feeTerms')}</dt>
              <dd className="text-small font-medium text-foreground">
                {locale === 'ar' ? subscription.fee_terms_ar : subscription.fee_terms_en || 'â€”'}
              </dd>
            </div>
            <div>
              <dt className="text-label text-muted-foreground">{t('subscription.agreedCapital')}</dt>
              <dd dir="ltr" className="text-small font-medium text-foreground">
                {money(subscription.agreed_capital)}
              </dd>
            </div>
            <div>
              <dt className="text-label text-muted-foreground">{t('subscription.startDate')}</dt>
              <dd className="text-small text-foreground">
                {subscription.start_date ? formatDate(subscription.start_date, locale) : 'â€”'}
              </dd>
            </div>
            <div>
              <dt className="text-label text-muted-foreground">{t('subscription.endDate')}</dt>
              <dd className="text-small text-foreground">
                {subscription.end_date ? formatDate(subscription.end_date, locale) : 'â€”'}
              </dd>
            </div>
          </dl>
        </section>
      ) : (
        <div className="flex items-start gap-3 rounded-2xl border border-dashed border-border p-6">
          <p className="text-body text-muted-foreground">{t('subscription.noSubscription')}</p>
        </div>
      )}

      {/* Request history */}
      <section>
        <h2 className="text-heading-3 mb-3 text-foreground">{t('subscription.requestHistory')}</h2>
        {requests.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-border p-6 text-center text-small text-muted-foreground">
            {t('subscription.noRequests')}
          </p>
        ) : (
          <div className="overflow-x-auto rounded-2xl border border-white/[0.06]">
            <table className="w-full min-w-[640px] text-small">
              <thead className="bg-muted/40 text-label uppercase text-muted-foreground">
                <tr>
                  <th className="px-4 py-2.5 text-start">{tc('number')}</th>
                  <th className="px-4 py-2.5 text-start">{tc('date')}</th>
                  <th className="px-4 py-2.5 text-start">{tc('plan')}</th>
                  <th className="px-4 py-2.5 text-end">{t('subscription.requestedCapital')}</th>
                  <th className="px-4 py-2.5 text-start">{t('subscription.status')}</th>
                  <th className="px-4 py-2.5 text-end">{tc('actions')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.04]">
                {requests.map((req) => (
                  <tr key={req.id}>
                    <td dir="ltr" className="whitespace-nowrap px-4 py-2.5 font-mono text-foreground">
                      {req.request_number ?? 'â€”'}
                    </td>
                    <td className="whitespace-nowrap px-4 py-2.5 text-foreground/80">
                      {formatDate(req.created_at, locale)}
                    </td>
                    <td className="px-4 py-2.5 text-foreground">
                      {req.management_plans
                        ? locale === 'ar'
                          ? req.management_plans.name_ar
                          : req.management_plans.name_en
                        : 'â€”'}
                    </td>
                    <td dir="ltr" className="px-4 py-2.5 text-end font-mono tabular-nums text-foreground/80">
                      {req.requested_capital === null ? 'â€”' : `$${formatNumber(req.requested_capital, locale)}`}
                    </td>
                    <td className="px-4 py-2.5">
                      <StatusBadge
                        kind="subscriptionRequest"
                        status={req.status}
                        label={t(`subscription.statuses.${req.status}`)}
                      />
                      {req.status_reason && (
                        <p className="mt-1 max-w-[220px] text-xs text-muted-foreground">{req.status_reason}</p>
                      )}
                    </td>
                    <td className="px-4 py-2.5 text-end">
                      {req.status === 'pending' && <CancelRequestButton id={req.id} />}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <p className="mt-2 text-small text-muted-foreground">{t('subscription.cancelPendingOnly')}</p>
      </section>
    </div>
  );
}
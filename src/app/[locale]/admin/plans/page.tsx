import { setRequestLocale } from 'next-intl/server';
import { getTranslations } from 'next-intl/server';
import { Layers } from 'lucide-react';
import { requireAdmin } from '@/lib/auth/session';
import { getAdminPlans } from '@/lib/data/admin';
import { PlanForm } from '@/components/admin/plan-form';
import { ActionButton } from '@/components/admin/action-button';
import { Badge } from '@/components/ui/badge';
import { formatNumber, type SupportedLocale } from '@/lib/utils/format';
import { routing } from '@/i18n/routing';

export const dynamic = 'force-dynamic';

export default async function AdminPlansPage({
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
  const tp = await getTranslations('plans');

  const FEE_KEY: Record<string, string> = {
    fixed_monthly: 'feeModeFixed',
    performance: 'feeModePerformance',
    hybrid: 'feeModeHybrid',
    custom: 'feeModeCustom',
  };

  const plans = await getAdminPlans();

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-heading-1 text-foreground">{t('plans.title')}</h1>
        <PlanForm triggerLabel={`+ ${t('plans.newPlan')}`} />
      </header>

      {plans.length === 0 ? (
        <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-border px-6 py-14 text-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/10 text-primary">
            <Layers className="h-7 w-7" aria-hidden="true" />
          </div>
          <p className="text-sm text-muted-foreground">{t('plans.empty')}</p>
        </div>
      ) : (
        <div className="grid gap-3 lg:grid-cols-2">
          {plans.map((plan) => (
            <article key={plan.id} className="rounded-2xl border border-white/[0.06] bg-card p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-heading-3 text-foreground">{plan.name_ar}</h2>
                <div className="flex items-center gap-2">
                  <Badge variant={plan.is_active ? 'success' : 'muted'}>
                    {plan.is_active ? t('plans.published') : t('plans.unpublished')}
                  </Badge>
                  {plan.is_featured && <Badge variant="primary">{tp('featured')}</Badge>}
                </div>
              </div>
              <p dir="ltr" className="mt-1 font-mono text-small text-muted-foreground">{plan.slug}</p>

              <dl className="mt-3 grid gap-2 text-small sm:grid-cols-2">
                <div>
                  <dt className="text-label text-muted-foreground">{t('plans.minCapital')}</dt>
                  <dd dir="ltr" className="text-foreground">
                    {plan.min_capital === null ? 'â€”' : `$${formatNumber(plan.min_capital, locale as SupportedLocale)}`}
                  </dd>
                </div>
                <div>
                  <dt className="text-label text-muted-foreground">{t('plans.feeMode')}</dt>
                  <dd className="text-foreground">
                    {tp(FEE_KEY[plan.fee_mode] ?? 'feeModeCustom')}
                  </dd>
                </div>
                <div>
                  <dt className="text-label text-muted-foreground">{t('plans.feeAmount')}</dt>
                  <dd dir="ltr" className="text-foreground">
                    {plan.management_fee_amount === null ? 'â€”' : `$${formatNumber(plan.management_fee_amount, locale as SupportedLocale)}`}
                  </dd>
                </div>
                <div>
                  <dt className="text-label text-muted-foreground">{t('plans.performancePct')}</dt>
                  <dd dir="ltr" className="text-foreground">
                    {plan.performance_fee_pct === null ? 'â€”' : `${plan.performance_fee_pct}%`}
                  </dd>
                </div>
              </dl>

              <div className="mt-4 flex flex-wrap gap-2 border-t border-white/[0.06] pt-4">
                <PlanForm plan={plan} triggerLabel={t('plans.editPlan')} />
                <ActionButton
                  endpoint={`/api/admin/plans/${plan.id}`}
                  body={{}}
                  method="DELETE"
                  label={plan.is_active ? t('plans.unpublish') : t('plans.publish')}
                  tone={plan.is_active ? 'danger' : 'success'}
                />
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
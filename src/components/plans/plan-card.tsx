import { Check, Star } from 'lucide-react';
import { getTranslations } from 'next-intl/server';
import { Link } from '@/i18n/navigation';
import type { ManagementPlan } from '@/types/database';
import { formatNumber } from '@/lib/utils/format';
import type { SupportedLocale } from '@/lib/utils/format';
import { cn } from '@/lib/utils/cn';

const FEE_MODE_KEY: Record<string, string> = {
  fixed_monthly: 'plans.feeModeFixed',
  performance: 'plans.feeModePerformance',
  hybrid: 'plans.feeModeHybrid',
  custom: 'plans.feeModeCustom',
};

const REPORT_KEY: Record<string, string> = {
  weekly: 'plans.reportsWeekly',
  biweekly: 'plans.reportsBiweekly',
  monthly: 'plans.reportsMonthly',
};

function feePeriodLabel(period: string | null, tFee: (key: string) => string): string {
  switch (period) {
    case 'quarterly':
      return tFee('plans.periodQuarterly');
    case 'yearly':
      return tFee('plans.periodYearly');
    default:
      return tFee('plans.periodMonthly');
  }
}

export async function PlanCard({
  plan,
  locale,
}: {
  plan: ManagementPlan;
  locale: string;
}) {
  const t = await getTranslations();
  const features = (locale === 'en' ? plan.features_en : plan.features_ar) ?? [];
  const featureList = Array.isArray(features) ? (features as string[]) : [];
  const isAr = locale === 'ar';
  const name = isAr ? plan.name_ar : plan.name_en;
  const description = isAr ? plan.description_ar : plan.description_en;

  const hasFixedFee = plan.management_fee_amount !== null && plan.management_fee_amount !== undefined;
  const hasPerformance = plan.performance_fee_pct !== null && plan.performance_fee_pct !== undefined;
  const showContact =
    !hasFixedFee && !hasPerformance && (plan.fee_mode === 'custom' || plan.fee_mode === null);

  return (
    <article
      className={cn(
        'relative flex flex-col rounded-3xl border p-6 transition-all duration-300 hover:-translate-y-1 sm:p-8',
        plan.is_featured
          ? 'border-primary/40 bg-card shadow-glow-sm'
          : 'border-white/[0.06] bg-card shadow-soft'
      )}
    >
      {plan.is_featured && (
        <span className="absolute -top-3 start-6 inline-flex items-center gap-1 rounded-full bg-gradient-to-r from-[#C9A24B] to-[#E9C97D] px-3 py-1 text-[11px] font-bold text-navy shadow-glow-sm">
          <Star className="h-3 w-3 fill-current" aria-hidden="true" />
          {t('plans.featured')}
        </span>
      )}

      <h3 className="text-heading-2 text-foreground">{name}</h3>
      {description && <p className="mt-2 text-small text-muted-foreground">{description}</p>}

      {/* Capital vs fees — clearly separated */}
      <dl className="mt-6 space-y-3">
        <div className="rounded-xl border border-white/[0.06] bg-muted/30 p-3">
          <dt className="text-label text-muted-foreground">{t('plans.capitalIsAtBroker')}</dt>
          <dd className="mt-1 text-body font-semibold text-foreground">
            {plan.min_capital !== null && plan.min_capital !== undefined ? (
              <>
                {t('home.minCapital')}:{' '}
                <span dir="ltr">${formatNumber(plan.min_capital, locale as SupportedLocale)}+</span>
              </>
            ) : (
              <span className="text-muted-foreground">{t('home.contactForDetails')}</span>
            )}
          </dd>
        </div>

        <div className="rounded-xl border border-white/[0.06] bg-muted/30 p-3">
          <dt className="text-label text-muted-foreground">{t('plans.feeIsServiceCost')}</dt>
          <dd className="mt-1 space-y-1 text-body font-semibold text-foreground">
            {showContact && <span className="text-muted-foreground">{t('plans.feeContact')}</span>}
            {hasFixedFee && (
              <span dir="ltr">
                {t('plans.feeFixedDetail', {
                  amount: `$${formatNumber(plan.management_fee_amount!, locale as SupportedLocale)}`,
                  period: feePeriodLabel(plan.management_fee_period, t),
                })}
              </span>
            )}
            {hasPerformance && (
              <span dir="ltr">
                {t('plans.feePerformanceDetail', {
                  pct: formatNumber(plan.performance_fee_pct!, locale as SupportedLocale),
                })}
              </span>
            )}
            <span className="mt-1 block text-label font-normal text-muted-foreground">
              {t(FEE_MODE_KEY[plan.fee_mode] ?? 'plans.feeModeCustom')}
            </span>
          </dd>
        </div>

        {plan.report_frequency && (
          <div className="rounded-xl border border-white/[0.06] bg-muted/30 p-3">
            <dt className="text-label text-muted-foreground">{t('home.reports')}</dt>
            <dd className="mt-1 text-body font-semibold text-foreground">
              {t(REPORT_KEY[plan.report_frequency] ?? 'plans.reportsMonthly')}
            </dd>
          </div>
        )}
      </dl>

      {featureList.length > 0 && (
        <ul className="mt-6 flex flex-col gap-2">
          <li className="text-label uppercase tracking-wider text-muted-foreground">
            {t('home.featuresIncluded')}
          </li>
          {featureList.map((feature, i) => (
            <li key={i} className="flex items-start gap-2 text-small text-foreground/80">
              <Check className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
              <span>{feature}</span>
            </li>
          ))}
        </ul>
      )}

      <div className="mt-8 flex-1" />
      <Link
        href="/register"
        className="tap-target inline-flex h-11 w-full items-center justify-center rounded-xl bg-gradient-to-r from-[#C9A24B] to-[#E9C97D] text-sm font-bold text-navy shadow-glow-sm transition-all hover:brightness-110 active:scale-[0.98]"
      >
        {t('home.requestPlan')}
      </Link>
    </article>
  );
}

import { setRequestLocale } from 'next-intl/server';
import { getTranslations } from 'next-intl/server';
import { requireUser } from '@/lib/auth/session';
import { getMyReviews, getMySubscriptions } from '@/lib/data/dashboard';
import { ReviewForm, ReviewStatusRow } from '@/components/dashboard/review-form';
import { formatDate } from '@/lib/utils/format';
import { routing } from '@/i18n/routing';

export const dynamic = 'force-dynamic';

export default async function DashboardReviewsPage({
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

  const [reviews, subscriptions] = await Promise.all([getMyReviews(), getMySubscriptions()]);
  const eligible = subscriptions.filter((s) =>
    ['active', 'paused', 'ended'].includes(s.status)
  );
  const reviewedSubscriptionIds = new Set(reviews.map((r) => r.subscription_id));
  const unreviewed = eligible.filter((s) => !reviewedSubscriptionIds.has(s.id));

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-heading-1 text-foreground">{t('reviews.title')}</h1>
          <p className="mt-1 text-small text-muted-foreground">{t('reviews.subtitle')}</p>
        </div>
        <ReviewForm subscriptions={unreviewed} />
      </header>

      {unreviewed.length === 0 && reviews.length === 0 && (
        <p className="rounded-2xl border border-dashed border-border p-6 text-center text-small text-muted-foreground">
          {t('reviews.empty')}
        </p>
      )}

      {reviews.length > 0 && (
        <div className="grid gap-3">
          {reviews.map((review) => (
            <article key={review.id} className="rounded-2xl border border-white/[0.06] bg-card p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <ReviewStatusRow review={review} />
                <span className="text-small text-muted-foreground">
                  {formatDate(review.created_at, locale)}
                </span>
              </div>
              <p className="mt-3 text-body text-foreground/85">{review.comment}</p>
              {review.status !== 'approved' && (
                <p className="mt-2 text-small text-muted-foreground">{t('reviews.privacyNote')}</p>
              )}
            </article>
          ))}
        </div>
      )}

      <p className="text-small text-muted-foreground">{t('reviews.editNote')}</p>
    </div>
  );
}
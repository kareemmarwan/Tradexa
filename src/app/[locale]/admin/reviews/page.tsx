import { setRequestLocale, getTranslations } from 'next-intl/server';
import { Star } from 'lucide-react';
import { requireAdmin } from '@/lib/auth/session';
import { getAdminReviews } from '@/lib/data/admin';
import { StatusBadge } from '@/components/shared/status-badge';
import { ReviewStars } from '@/components/landing/review-stars';
import { ActionButton, PromptActionButton } from '@/components/admin/action-button';
import { formatDateTime } from '@/lib/utils/format';
import { routing } from '@/i18n/routing';

export const dynamic = 'force-dynamic';

export default async function AdminReviewsPage({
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
  const ts = await getTranslations('status');

  const reviews = await getAdminReviews();

  return (
    <div className="flex flex-col gap-6">
      <header>
        <h1 className="text-heading-1 text-foreground">{t('reviews.title')}</h1>
        <p className="mt-1 text-small text-muted-foreground">{t('reviews.approveNote')}</p>
      </header>

      {reviews.length === 0 ? (
        <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-border px-6 py-14 text-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/10 text-primary">
            <Star className="h-7 w-7" aria-hidden="true" />
          </div>
          <p className="text-sm text-muted-foreground">{t('reviews.empty')}</p>
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          {reviews.map((review) => (
            <article key={review.id} className="rounded-2xl border border-white/[0.06] bg-card p-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <ReviewStars rating={review.rating} />
                <StatusBadge kind="review" status={review.status} label={ts(`review.${review.status}`)} />
              </div>

              <blockquote className="mt-3 text-small text-foreground/85">â€œ{review.comment}â€‌</blockquote>

              <dl className="mt-3 grid gap-3 text-small sm:grid-cols-3">
                <div>
                  <dt className="text-label text-muted-foreground">{t('reviews.client')}</dt>
                  <dd className="text-foreground">
                    {review.profiles?.full_name || review.user_id.slice(0, 8)}
                  </dd>
                </div>
                <div>
                  <dt className="text-label text-muted-foreground">{t('reviews.subscription')}</dt>
                  <dd className="text-foreground">
                    {review.subscriptions
                      ? locale === 'ar'
                        ? review.subscriptions.plan_name_ar
                        : review.subscriptions.plan_name_en
                      : 'â€”'}
                  </dd>
                </div>
                <div>
                  <dt className="text-label text-muted-foreground">{t('reviews.displayName')}</dt>
                  <dd className="text-foreground">{review.display_name || 'â€”'}</dd>
                </div>
              </dl>

              <p className="mt-2 text-label text-muted-foreground">
                {formatDateTime(review.created_at, locale)}
              </p>

              <div className="mt-4 flex flex-wrap gap-2 border-t border-white/[0.06] pt-4">
                <PromptActionButton
                  endpoint={`/api/admin/reviews/${review.id}`}
                  buildBody={(value) => ({ action: 'approve', displayName: value })}
                  label={t('reviews.approve')}
                  promptLabel={t('reviews.displayNamePlaceholder')}
                  tone="success"
                  disabled={review.status !== 'pending'}
                  required
                />
                <ActionButton
                  endpoint={`/api/admin/reviews/${review.id}`}
                  body={{ action: 'hide' }}
                  label={t('reviews.hide')}
                  tone="warning"
                  disabled={review.status === 'hidden'}
                />
                <ActionButton
                  endpoint={`/api/admin/reviews/${review.id}`}
                  body={{ action: 'reject' }}
                  label={t('reviews.reject')}
                  tone="danger"
                  disabled={review.status !== 'pending'}
                />
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
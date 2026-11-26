'use client';

import * as React from 'react';
import { useTranslations } from 'next-intl';
import { useRouter } from '@/i18n/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'sonner';
import { Star } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Modal } from '@/components/ui/modal';
import { ReviewStars } from '@/components/landing/review-stars';
import { createReviewSchema, type ReviewInput } from '@/lib/validation';
import type { SubscriptionWithPlan, Review } from '@/types/database';

export function ReviewForm({
  subscriptions,
}: {
  subscriptions: SubscriptionWithPlan[];
}) {
  const t = useTranslations('dashboard');
  const tc = useTranslations('common');
  const router = useRouter();
  const [open, setOpen] = React.useState(false);

  const schema = React.useMemo(() => createReviewSchema(), []);
  const form = useForm<ReviewInput>({
    resolver: zodResolver(schema),
    defaultValues: {
      subscriptionId: subscriptions[0]?.id ?? '',
      rating: 5,
      comment: '',
    },
  });

  const rating = form.watch('rating');

  async function onSubmit(values: ReviewInput) {
    const res = await fetch('/api/reviews', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(values),
    });
    if (res.ok) {
      toast.success(t('reviews.submitted'));
      setOpen(false);
      form.reset();
      router.refresh();
    } else {
      const body = (await res.json().catch(() => ({}))) as { error?: string };
      toast.error(body.error ?? tc('errors.generic'));
    }
  }

  return (
    <>
      <Button
        onClick={() => setOpen(true)}
        disabled={subscriptions.length === 0}
        className="w-fit"
      >
        <Star className="h-4 w-4" aria-hidden="true" />
        {t('reviews.submit')}
      </Button>

      <Modal open={open} onClose={() => setOpen(false)} title={t('reviews.yourReview')}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="flex flex-col gap-4" noValidate>
          <div>
            <Label htmlFor="rev-sub" required>
              {t('reviews.selectSubscription')}
            </Label>
            <select
              id="rev-sub"
              className="mt-1.5 h-11 w-full rounded-xl border border-input bg-card px-3 text-body text-foreground"
              {...form.register('subscriptionId')}
            >
              {subscriptions.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.plan_name_ar} — {s.plan_name_en}
                </option>
              ))}
            </select>
          </div>

          <div>
            <Label required>{t('reviews.rating')}</Label>
            <div className="mt-2 flex items-center gap-1.5">
              {[1, 2, 3, 4, 5].map((value) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => form.setValue('rating', value)}
                  aria-label={`${value}/5`}
                  aria-pressed={rating === value}
                  className="tap-target inline-flex h-9 w-9 items-center justify-center rounded-lg border border-white/[0.08] bg-white/[0.04] transition-colors hover:border-primary/40"
                >
                  <Star
                    className={value <= rating ? 'h-4 w-4 fill-current text-primary' : 'h-4 w-4 text-muted-foreground'}
                    aria-hidden="true"
                  />
                </button>
              ))}
              <ReviewStars rating={rating} className="ms-2" />
            </div>
          </div>

          <div>
            <Label htmlFor="rev-comment" required>
              {t('reviews.comment')}
            </Label>
            <Textarea
              id="rev-comment"
              rows={4}
              placeholder={t('reviews.commentPlaceholder')}
              invalid={!!form.formState.errors.comment}
              {...form.register('comment')}
            />
            {form.formState.errors.comment && (
              <p className="mt-1 text-xs text-destructive">{t('reviews.editNote')}</p>
            )}
          </div>

          <p className="rounded-lg bg-muted/40 p-3 text-xs text-muted-foreground">
            {t('reviews.privacyNote')}
          </p>

          <div className="flex gap-2">
            <Button type="submit" loading={form.formState.isSubmitting} className="flex-1">
              {t('reviews.submit')}
            </Button>
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>
              {tc('cancel')}
            </Button>
          </div>
        </form>
      </Modal>
    </>
  );
}

export function ReviewStatusRow({ review }: { review: Review }) {
  const t = useTranslations('dashboard');
  return (
    <span className="inline-flex items-center gap-2">
      <ReviewStars rating={review.rating} />
      <span className="text-small text-muted-foreground">
        {t(`reviews.statuses.${review.status}`)}
      </span>
    </span>
  );
}

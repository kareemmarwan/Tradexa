'use client';

import * as React from 'react';
import { useTranslations } from 'next-intl';
import { useRouter } from '@/i18n/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'sonner';
import { BadgeCheck, Ban } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Modal } from '@/components/ui/modal';
import { createSubscriptionRequestSchema, type SubscriptionRequestInput } from '@/lib/validation';
import type { ManagementPlan } from '@/types/database';

export function SubscriptionRequestForm({
  plans,
  defaultPlanId,
  defaultPhone,
}: {
  plans: ManagementPlan[];
  defaultPlanId?: string;
  defaultPhone?: string;
}) {
  const t = useTranslations('dashboard');
  const tv = useTranslations('validation');
  const tc = useTranslations('common');
  const router = useRouter();
  const [open, setOpen] = React.useState(false);

  const schema = React.useMemo(() => createSubscriptionRequestSchema(), []);
  const form = useForm<SubscriptionRequestInput>({
    resolver: zodResolver(schema),
    defaultValues: {
      planId: defaultPlanId ?? plans[0]?.id ?? '',
      requestedCapital: null,
      brokerName: '',
      accountPlatform: 'unknown',
      contactPhone: defaultPhone ?? '',
      contactWhatsapp: '',
      notes: '',
    },
  });

  async function onSubmit(values: SubscriptionRequestInput) {
    const res = await fetch('/api/subscriptions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(values),
    });
    if (res.ok) {
      toast.success(t('subscription.submitted'));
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
      <Button onClick={() => setOpen(true)} disabled={plans.length === 0} className="w-fit">
        <BadgeCheck className="h-4 w-4" aria-hidden="true" />
        {t('subscription.requestNew')}
      </Button>

      <Modal open={open} onClose={() => setOpen(false)} title={t('subscription.formTitle')}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="flex flex-col gap-4" noValidate>
          <div>
            <Label htmlFor="sub-plan" required>
              {t('subscription.selectPlan')}
            </Label>
            <select
              id="sub-plan"
              className="mt-1.5 h-11 w-full rounded-xl border border-input bg-card px-3 text-body text-foreground"
              {...form.register('planId')}
            >
              {plans.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name_ar}
                </option>
              ))}
            </select>
          </div>

          <div>
            <Label htmlFor="sub-capital">{t('subscription.requestedCapital')}</Label>
            <Input
              id="sub-capital"
              type="number"
              step="0.01"
              min="0"
              dir="ltr"
              placeholder="10000"
              {...form.register('requestedCapital')}
            />
            <p className="mt-1 text-xs text-muted-foreground">
              {t('subscription.requestedCapitalHint')}
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <Label htmlFor="sub-broker">{t('subscription.brokerName')}</Label>
              <Input id="sub-broker" dir="ltr" {...form.register('brokerName')} />
            </div>
            <div>
              <Label htmlFor="sub-platform">{t('subscription.platform')}</Label>
              <select
                id="sub-platform"
                className="h-11 w-full rounded-xl border border-input bg-card px-3 text-body text-foreground"
                {...form.register('accountPlatform')}
              >
                <option value="mt4">MT4</option>
                <option value="mt5">MT5</option>
                <option value="ctrader">cTrader</option>
                <option value="other">Other</option>
                <option value="unknown">—</option>
              </select>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <Label htmlFor="sub-phone">{t('subscription.contactPhone')}</Label>
              <Input id="sub-phone" type="tel" dir="ltr" {...form.register('contactPhone')} />
              {form.formState.errors.contactPhone && (
                <p className="mt-1 text-xs text-destructive">{tv('phoneInvalid')}</p>
              )}
            </div>
            <div>
              <Label htmlFor="sub-whatsapp">{t('subscription.contactWhatsapp')}</Label>
              <Input id="sub-whatsapp" type="tel" dir="ltr" {...form.register('contactWhatsapp')} />
              {form.formState.errors.contactWhatsapp && (
                <p className="mt-1 text-xs text-destructive">{tv('phoneInvalid')}</p>
              )}
            </div>
          </div>

          <div>
            <Label htmlFor="sub-notes">{t('subscription.notes')}</Label>
            <Textarea
              id="sub-notes"
              rows={3}
              placeholder={t('subscription.notesPlaceholder')}
              {...form.register('notes')}
            />
          </div>

          <p className="rounded-lg bg-muted/40 p-3 text-xs text-muted-foreground">
            {t('subscription.submitNote')}
          </p>

          <div className="flex gap-2">
            <Button type="submit" loading={form.formState.isSubmitting} className="flex-1">
              {t('subscription.submit')}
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

export function CancelRequestButton({ id }: { id: string }) {
  const t = useTranslations('dashboard');
  const tc = useTranslations('common');
  const router = useRouter();
  const [busy, setBusy] = React.useState(false);

  async function cancel() {
    setBusy(true);
    const res = await fetch(`/api/subscriptions/${id}/cancel`, { method: 'POST' });
    setBusy(false);
    if (res.ok) {
      toast.success(t('subscription.cancelled'));
      router.refresh();
    } else {
      toast.error(tc('errors.generic'));
    }
  }

  return (
    <button
      type="button"
      onClick={cancel}
      disabled={busy}
      className="tap-target inline-flex h-8 items-center gap-1.5 rounded-lg border border-red-500/25 bg-red-500/[0.06] px-3 text-small font-medium text-red-400 transition-colors hover:bg-red-500/[0.12] disabled:opacity-40"
    >
      <Ban className="h-3.5 w-3.5" aria-hidden="true" />
      {t('subscription.cancelRequest')}
    </button>
  );
}

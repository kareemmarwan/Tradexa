'use client';

import * as React from 'react';
import { useTranslations } from 'next-intl';
import { useRouter } from '@/i18n/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'sonner';
import { HandCoins } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Modal } from '@/components/ui/modal';
import { createWithdrawalSchema, type WithdrawalInput } from '@/lib/validation';
import type { AccountWithSubscription } from '@/types/database';
import { maskAccountRef } from '@/lib/finance';

export function WithdrawalForm({ accounts }: { accounts: AccountWithSubscription[] }) {
  const t = useTranslations('dashboard');
  const tc = useTranslations('common');
  const tv = useTranslations('validation');
  const router = useRouter();
  const [open, setOpen] = React.useState(false);

  const schema = React.useMemo(() => createWithdrawalSchema(), []);
  const form = useForm<WithdrawalInput>({
    resolver: zodResolver(schema),
    defaultValues: {
      tradingAccountId: accounts[0]?.id ?? '',
      amount: 0,
      method: 'bank_transfer',
      destinationDetails: '',
      clientNotes: '',
    },
  });

  const selectedId = form.watch('tradingAccountId');
  const selected = accounts.find((a) => a.id === selectedId);

  async function onSubmit(values: WithdrawalInput) {
    const res = await fetch('/api/withdrawals', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(values),
    });
    if (res.ok) {
      toast.success(t('withdrawals.submitted'));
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
        disabled={accounts.length === 0}
        className="w-fit"
      >
        <HandCoins className="h-4 w-4" aria-hidden="true" />
        {t('withdrawals.newRequest')}
      </Button>

      <Modal open={open} onClose={() => setOpen(false)} title={t('withdrawals.formTitle')}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="flex flex-col gap-4" noValidate>
          <div>
            <Label htmlFor="wd-account" required>
              {t('withdrawals.account')}
            </Label>
            <select
              id="wd-account"
              className="mt-1.5 h-11 w-full rounded-xl border border-input bg-card px-3 text-body text-foreground"
              {...form.register('tradingAccountId')}
            >
              {accounts.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.broker_name} ({maskAccountRef(a.account_ref)}) — {a.currency}
                </option>
              ))}
            </select>
          </div>

          <div>
            <Label htmlFor="wd-amount" required>
              {t('withdrawals.amount')}
            </Label>
            <Input
              id="wd-amount"
              type="number"
              step="0.01"
              min="0"
              dir="ltr"
              invalid={!!form.formState.errors.amount}
              {...form.register('amount')}
            />
            <p className="mt-1 text-xs text-muted-foreground">
              {t('withdrawals.amountHint')} {selected ? `(${selected.currency})` : ''}
            </p>
            {form.formState.errors.amount && (
              <p className="mt-1 text-xs text-destructive">{tv(form.formState.errors.amount.message!)}</p>
            )}
          </div>

          <div>
            <Label htmlFor="wd-destination" required>
              {t('withdrawals.destination')}
            </Label>
            <Input
              id="wd-destination"
              dir="ltr"
              placeholder={t('withdrawals.destinationPlaceholder')}
              invalid={!!form.formState.errors.destinationDetails}
              {...form.register('destinationDetails')}
            />
            {form.formState.errors.destinationDetails && (
              <p className="mt-1 text-xs text-destructive">{tv('destinationRequired')}</p>
            )}
          </div>

          <div>
            <Label htmlFor="wd-notes">{t('withdrawals.clientNotes')}</Label>
            <Textarea id="wd-notes" rows={3} {...form.register('clientNotes')} />
          </div>

          <p className="rounded-lg bg-muted/40 p-3 text-xs text-muted-foreground">
            {t('withdrawals.submitNote')}
          </p>

          <div className="flex gap-2">
            <Button type="submit" loading={form.formState.isSubmitting} className="flex-1">
              {t('withdrawals.submit')}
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

export function CancelWithdrawalButton({ id, disabled }: { id: string; disabled: boolean }) {
  const t = useTranslations('dashboard');
  const tc = useTranslations('common');
  const router = useRouter();
  const [busy, setBusy] = React.useState(false);

  async function cancel() {
    setBusy(true);
    const res = await fetch(`/api/withdrawals/${id}/cancel`, { method: 'POST' });
    setBusy(false);
    if (res.ok) {
      toast.success(t('withdrawals.cancelled'));
      router.refresh();
    } else {
      toast.error(tc('errors.generic'));
    }
  }

  return (
    <button
      type="button"
      onClick={cancel}
      disabled={disabled || busy}
      className="tap-target inline-flex h-8 items-center rounded-lg border border-red-500/25 bg-red-500/[0.06] px-3 text-small font-medium text-red-400 transition-colors hover:bg-red-500/[0.12] disabled:cursor-not-allowed disabled:opacity-40"
    >
      {t('withdrawals.cancel')}
    </button>
  );
}

'use client';

import * as React from 'react';
import { useTranslations } from 'next-intl';
import { useRouter } from '@/i18n/navigation';
import { toast } from 'sonner';
import { Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Modal } from '@/components/ui/modal';
import type { AccountOption } from '@/components/admin/snapshot-form';

export interface ClientOption {
  id: string;
  label: string;
}

const inputCls = 'h-11 w-full rounded-xl border border-input bg-card px-3 text-body text-foreground';

const ENTRY_TYPES = [
  'deposit',
  'withdrawal',
  'management_fee',
  'performance_fee',
  'subscription_fee',
  'adjustment_credit',
  'adjustment_debit',
  'trade_result',
] as const;

export function FinanceEntryForm({
  clients,
  accounts,
}: {
  clients: ClientOption[];
  accounts: AccountOption[];
}) {
  const t = useTranslations('admin');
  const td = useTranslations('dashboard');
  const tc = useTranslations('common');
  const router = useRouter();
  const [open, setOpen] = React.useState(false);
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  function typeLabel(type: string): string {
    return td(`finance.entryType${type.split('_').map((p) => p[0]?.toUpperCase() + p.slice(1)).join('')}`);
  }

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    const form = event.currentTarget;
    const data = new FormData(form);
    setBusy(true);
    const res = await fetch('/api/admin/finance', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        type: data.get('type'),
        userId: data.get('userId'),
        tradingAccountId: data.get('tradingAccountId') || null,
        amount: data.get('amount'),
        reference: data.get('reference') || undefined,
        notes: data.get('notes') || undefined,
      }),
    });
    setBusy(false);
    if (res.ok) {
      toast.success(tc('confirm'));
      form.reset();
      setOpen(false);
      router.refresh();
    } else {
      const body = (await res.json().catch(() => ({}))) as { error?: string };
      setError(body.error ?? tc('errors.generic'));
    }
  }

  return (
    <>
      <Button onClick={() => setOpen(true)} className="w-fit" disabled={clients.length === 0}>
        <Plus className="h-4 w-4" aria-hidden="true" />
        {t('finance.newEntry')}
      </Button>
      <Modal open={open} onClose={() => setOpen(false)} title={t('finance.newEntry')}>
        <form onSubmit={submit} className="flex flex-col gap-4" noValidate>
          {error && <p className="rounded-lg bg-destructive/10 p-3 text-small text-destructive">{error}</p>}
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <Label htmlFor="entry-type" required>{t('finance.entryType')}</Label>
              <select id="entry-type" name="type" className={inputCls}>
                {ENTRY_TYPES.map((type) => (
                  <option key={type} value={type}>{typeLabel(type)}</option>
                ))}
              </select>
            </div>
            <div>
              <Label htmlFor="entry-user" required>{tc('client')}</Label>
              <select id="entry-user" name="userId" className={inputCls} required>
                {clients.map((c) => (
                  <option key={c.id} value={c.id}>{c.label}</option>
                ))}
              </select>
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <Label htmlFor="entry-account">{t('finance.account')}</Label>
              <select id="entry-account" name="tradingAccountId" className={inputCls} defaultValue="">
                <option value="">—</option>
                {accounts.map((a) => (
                  <option key={a.id} value={a.id}>{a.label}</option>
                ))}
              </select>
            </div>
            <div>
              <Label htmlFor="entry-amount" required>{t('finance.amount')}</Label>
              <Input id="entry-amount" name="amount" type="number" step="0.01" dir="ltr" required />
            </div>
          </div>
          <div>
            <Label htmlFor="entry-reference">{t('finance.reference')}</Label>
            <Input id="entry-reference" name="reference" dir="ltr" maxLength={200} />
          </div>
          <div>
            <Label htmlFor="entry-notes">{t('finance.notes')}</Label>
            <Textarea id="entry-notes" name="notes" rows={2} />
          </div>
          <p className="rounded-lg bg-muted/40 p-3 text-xs text-muted-foreground">
            {t('finance.reversalNote')}
          </p>
          <div className="flex gap-2">
            <Button type="submit" loading={busy} className="flex-1">
              {tc('save')}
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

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

export interface AccountOption {
  id: string;
  label: string;
}

const inputCls = 'h-11 w-full rounded-xl border border-input bg-card px-3 text-body text-foreground';

export function SnapshotForm({ accounts }: { accounts: AccountOption[] }) {
  const t = useTranslations('admin');
  const tc = useTranslations('common');
  const router = useRouter();
  const [open, setOpen] = React.useState(false);
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    const form = event.currentTarget;
    const data = new FormData(form);
    setBusy(true);
    const res = await fetch('/api/admin/snapshots', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        tradingAccountId: data.get('tradingAccountId'),
        snapshotDate: data.get('snapshotDate'),
        balance: data.get('balance'),
        equity: data.get('equity') || null,
        floatingPnl: data.get('floatingPnl') || null,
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
      <Button onClick={() => setOpen(true)} className="w-fit">
        <Plus className="h-4 w-4" aria-hidden="true" />
        {t('performance.newSnapshot')}
      </Button>
      <Modal open={open} onClose={() => setOpen(false)} title={t('performance.newSnapshot')}>
        <form onSubmit={submit} className="flex flex-col gap-4" noValidate>
          {error && <p className="rounded-lg bg-destructive/10 p-3 text-small text-destructive">{error}</p>}
          <div>
            <Label htmlFor="snap-account" required>{t('accounts.title')}</Label>
            <select id="snap-account" name="tradingAccountId" className={inputCls} required>
              {accounts.map((a) => (
                <option key={a.id} value={a.id}>{a.label}</option>
              ))}
            </select>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <Label htmlFor="snap-date" required>{t('performance.snapshotDate')}</Label>
              <Input id="snap-date" name="snapshotDate" type="date" required />
            </div>
            <div>
              <Label htmlFor="snap-balance" required>{t('performance.balance')}</Label>
              <Input id="snap-balance" name="balance" type="number" step="0.01" dir="ltr" required />
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <Label htmlFor="snap-equity">{t('performance.equity')}</Label>
              <Input id="snap-equity" name="equity" type="number" step="0.01" dir="ltr" />
            </div>
            <div>
              <Label htmlFor="snap-floating">{t('performance.floatingPnl')}</Label>
              <Input id="snap-floating" name="floatingPnl" type="number" step="0.01" dir="ltr" />
            </div>
          </div>
          <div>
            <Label htmlFor="snap-notes">{t('accounts.notes')}</Label>
            <Textarea id="snap-notes" name="notes" rows={2} />
          </div>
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

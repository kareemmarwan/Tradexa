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

const inputCls = 'h-11 w-full rounded-xl border border-input bg-card px-3 text-body text-foreground';

export function TradeForm({ accounts }: { accounts: AccountOption[] }) {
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
    const res = await fetch('/api/admin/trades', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        tradingAccountId: data.get('tradingAccountId'),
        ticketRef: data.get('ticketRef') || undefined,
        symbol: data.get('symbol'),
        side: data.get('side'),
        volume: data.get('volume'),
        openedAt: data.get('openedAt'),
        closedAt: data.get('closedAt'),
        openPrice: data.get('openPrice') || null,
        closePrice: data.get('closePrice') || null,
        pnl: data.get('pnl'),
        commission: data.get('commission') || 0,
        swap: data.get('swap') || 0,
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
        {t('performance.newTrade')}
      </Button>
      <Modal open={open} onClose={() => setOpen(false)} title={t('performance.newTrade')}>
        <form onSubmit={submit} className="flex flex-col gap-4" noValidate>
          {error && <p className="rounded-lg bg-destructive/10 p-3 text-small text-destructive">{error}</p>}
          <div>
            <Label htmlFor="trade-account" required>{t('accounts.title')}</Label>
            <select id="trade-account" name="tradingAccountId" className={inputCls} required>
              {accounts.map((a) => (
                <option key={a.id} value={a.id}>{a.label}</option>
              ))}
            </select>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <Label htmlFor="trade-ref">{t('performance.ticketRef')}</Label>
              <Input id="trade-ref" name="ticketRef" dir="ltr" maxLength={60} />
            </div>
            <div>
              <Label htmlFor="trade-symbol" required>{t('performance.symbol')}</Label>
              <Input id="trade-symbol" name="symbol" dir="ltr" required placeholder="XAUUSD" />
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <Label htmlFor="trade-side" required>{t('performance.side')}</Label>
              <select id="trade-side" name="side" className={inputCls}>
                <option value="buy">buy</option>
                <option value="sell">sell</option>
              </select>
            </div>
            <div>
              <Label htmlFor="trade-volume" required>{t('performance.volume')}</Label>
              <Input id="trade-volume" name="volume" type="number" step="0.01" dir="ltr" required />
            </div>
            <div>
              <Label htmlFor="trade-pnl" required>{t('performance.pnl')}</Label>
              <Input id="trade-pnl" name="pnl" type="number" step="0.01" dir="ltr" required />
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <Label htmlFor="trade-opened" required>{t('performance.openedAt')}</Label>
              <Input id="trade-opened" name="openedAt" type="datetime-local" required />
            </div>
            <div>
              <Label htmlFor="trade-closed" required>{t('performance.closedAt')}</Label>
              <Input id="trade-closed" name="closedAt" type="datetime-local" required />
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-4">
            <div>
              <Label htmlFor="trade-openprice">{t('performance.openPrice')}</Label>
              <Input id="trade-openprice" name="openPrice" type="number" step="0.00001" dir="ltr" />
            </div>
            <div>
              <Label htmlFor="trade-closeprice">{t('performance.closePrice')}</Label>
              <Input id="trade-closeprice" name="closePrice" type="number" step="0.00001" dir="ltr" />
            </div>
            <div>
              <Label htmlFor="trade-commission">{t('performance.commission')}</Label>
              <Input id="trade-commission" name="commission" type="number" step="0.01" dir="ltr" defaultValue="0" />
            </div>
            <div>
              <Label htmlFor="trade-swap">{t('performance.swap')}</Label>
              <Input id="trade-swap" name="swap" type="number" step="0.01" dir="ltr" defaultValue="0" />
            </div>
          </div>
          <div>
            <Label htmlFor="trade-notes">{t('accounts.notes')}</Label>
            <Textarea id="trade-notes" name="notes" rows={2} />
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

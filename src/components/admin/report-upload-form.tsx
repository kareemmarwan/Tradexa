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

export function ReportUploadForm({ accounts }: { accounts: AccountOption[] }) {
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
    const res = await fetch('/api/admin/reports', { method: 'POST', body: data });
    setBusy(false);
    if (res.ok) {
      toast.success(t('reports.uploaded'));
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
        {t('reports.newReport')}
      </Button>
      <Modal open={open} onClose={() => setOpen(false)} title={t('reports.newReport')}>
        <form onSubmit={submit} className="flex flex-col gap-4" noValidate>
          {error && <p className="rounded-lg bg-destructive/10 p-3 text-small text-destructive">{error}</p>}
          <div>
            <Label htmlFor="report-account" required>{t('reports.account')}</Label>
            <select id="report-account" name="tradingAccountId" className={inputCls} required>
              {accounts.map((a) => (
                <option key={a.id} value={a.id}>{a.label}</option>
              ))}
            </select>
          </div>
          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <Label htmlFor="report-period" required>{t('reports.periodType')}</Label>
              <select id="report-period" name="periodType" className={inputCls}>
                <option value="weekly">weekly</option>
                <option value="monthly">monthly</option>
                <option value="quarterly">quarterly</option>
              </select>
            </div>
            <div>
              <Label htmlFor="report-start" required>{t('reports.periodStart')}</Label>
              <Input id="report-start" name="periodStart" type="date" required />
            </div>
            <div>
              <Label htmlFor="report-end" required>{t('reports.periodEnd')}</Label>
              <Input id="report-end" name="periodEnd" type="date" required />
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <Label htmlFor="report-titleAr">{t('reports.titleAr')}</Label>
              <Input id="report-titleAr" name="titleAr" />
            </div>
            <div>
              <Label htmlFor="report-titleEn">{t('reports.titleEn')}</Label>
              <Input id="report-titleEn" name="titleEn" dir="ltr" />
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <Label htmlFor="report-summaryAr">{t('reports.summaryAr')}</Label>
              <Textarea id="report-summaryAr" name="summaryAr" rows={3} />
            </div>
            <div>
              <Label htmlFor="report-summaryEn">{t('reports.summaryEn')}</Label>
              <Textarea id="report-summaryEn" name="summaryEn" rows={3} dir="ltr" />
            </div>
          </div>
          <div>
            <Label htmlFor="report-pnl">{t('reports.realizedPnl')}</Label>
            <Input id="report-pnl" name="realizedPnl" type="number" step="0.01" dir="ltr" />
            <p className="mt-1 text-xs text-muted-foreground">{t('reports.metricsNote')}</p>
          </div>
          <div>
            <Label htmlFor="report-file" required>{t('reports.file')}</Label>
            <Input
              id="report-file"
              name="file"
              type="file"
              accept=".pdf,.png,.jpg,.jpeg,.webp"
              required
              className="file:mr-3 file:rounded-lg file:border-0 file:bg-primary/10 file:px-3 file:py-1.5 file:text-small file:text-primary"
            />
          </div>
          <div className="flex gap-2">
            <Button type="submit" loading={busy} className="flex-1">
              {t('reports.upload')}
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

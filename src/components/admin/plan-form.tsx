'use client';

import * as React from 'react';
import { useTranslations } from 'next-intl';
import { useRouter } from '@/i18n/navigation';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Modal } from '@/components/ui/modal';
import { createAdminSchemas } from '@/lib/validation';
import type { ManagementPlan } from '@/types/database';

const schemas = createAdminSchemas();

export function PlanForm({
  plan,
  triggerLabel,
}: {
  plan?: ManagementPlan;
  triggerLabel: string;
}) {
  const t = useTranslations('admin');
  const tc = useTranslations('common');
  const router = useRouter();
  const [open, setOpen] = React.useState(false);
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const [form, setForm] = React.useState(() => ({
    slug: plan?.slug ?? '',
    nameAr: plan?.name_ar ?? '',
    nameEn: plan?.name_en ?? '',
    descriptionAr: plan?.description_ar ?? '',
    descriptionEn: plan?.description_en ?? '',
    minCapital: plan?.min_capital?.toString() ?? '',
    feeMode: plan?.fee_mode ?? 'custom',
    feeAmount: plan?.management_fee_amount?.toString() ?? '',
    feePeriod: plan?.management_fee_period ?? 'monthly',
    performancePct: plan?.performance_fee_pct?.toString() ?? '',
    reportFrequency: plan?.report_frequency ?? 'monthly',
    featuresAr: plan ? (plan.features_ar as string[] | null)?.join('\n') ?? '' : '',
    featuresEn: plan ? (plan.features_en as string[] | null)?.join('\n') ?? '' : '',
    isActive: plan?.is_active ?? false,
    isFeatured: plan?.is_featured ?? false,
    sortOrder: plan?.sort_order?.toString() ?? '0',
  }));

  function set<K extends keyof typeof form>(key: K, value: (typeof form)[K]) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);

    const parsed = schemas.planSchema.safeParse({
      slug: form.slug,
      nameAr: form.nameAr,
      nameEn: form.nameEn,
      descriptionAr: form.descriptionAr || undefined,
      descriptionEn: form.descriptionEn || undefined,
      minCapital: form.minCapital,
      feeMode: form.feeMode,
      managementFeeAmount: form.feeAmount,
      managementFeePeriod: form.feeAmount ? form.feePeriod : null,
      performanceFeePct: form.performancePct,
      reportFrequency: form.reportFrequency,
      featuresAr: form.featuresAr.split('\n').map((s) => s.trim()).filter(Boolean),
      featuresEn: form.featuresEn.split('\n').map((s) => s.trim()).filter(Boolean),
      isActive: form.isActive,
      isFeatured: form.isFeatured,
      sortOrder: form.sortOrder,
    });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? tc('errors.generic'));
      return;
    }

    setBusy(true);
    const res = plan
      ? await fetch(`/api/admin/plans/${plan.id}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(parsed.data),
        })
      : await fetch('/api/admin/plans', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(parsed.data),
        });
    setBusy(false);
    if (res.ok) {
      toast.success(tc('save'));
      setOpen(false);
      router.refresh();
    } else {
      const body = (await res.json().catch(() => ({}))) as { error?: string };
      setError(body.error ?? tc('errors.generic'));
    }
  }

  const inputCls = 'h-11 w-full rounded-xl border border-input bg-card px-3 text-body text-foreground';

  return (
    <>
      <Button onClick={() => setOpen(true)} className="w-fit">
        {triggerLabel}
      </Button>
      <Modal open={open} onClose={() => setOpen(false)} title={triggerLabel}>
        <form onSubmit={submit} className="flex flex-col gap-4" noValidate>
          {error && <p className="rounded-lg bg-destructive/10 p-3 text-small text-destructive">{error}</p>}

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <Label htmlFor="plan-nameAr" required>{t('plans.nameAr')}</Label>
              <Input id="plan-nameAr" value={form.nameAr} onChange={(e) => set('nameAr', e.target.value)} />
            </div>
            <div>
              <Label htmlFor="plan-nameEn" required>{t('plans.nameEn')}</Label>
              <Input id="plan-nameEn" dir="ltr" value={form.nameEn} onChange={(e) => set('nameEn', e.target.value)} />
            </div>
          </div>

          <div>
            <Label htmlFor="plan-slug" required>{t('plans.slug')}</Label>
            <Input id="plan-slug" dir="ltr" value={form.slug} onChange={(e) => set('slug', e.target.value)} disabled={!!plan} />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <Label htmlFor="plan-descAr">{t('plans.descriptionAr')}</Label>
              <Textarea id="plan-descAr" rows={2} value={form.descriptionAr} onChange={(e) => set('descriptionAr', e.target.value)} />
            </div>
            <div>
              <Label htmlFor="plan-descEn">{t('plans.descriptionEn')}</Label>
              <Textarea id="plan-descEn" dir="ltr" rows={2} value={form.descriptionEn} onChange={(e) => set('descriptionEn', e.target.value)} />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <Label htmlFor="plan-min">{t('plans.minCapital')}</Label>
              <Input id="plan-min" type="number" step="0.01" dir="ltr" value={form.minCapital} onChange={(e) => set('minCapital', e.target.value)} />
            </div>
            <div>
              <Label htmlFor="plan-feemode" required>{t('plans.feeMode')}</Label>
              <select id="plan-feemode" className={inputCls} value={form.feeMode} onChange={(e) => set('feeMode', e.target.value as typeof form.feeMode)}>
                <option value="fixed_monthly">fixed_monthly</option>
                <option value="performance">performance</option>
                <option value="hybrid">hybrid</option>
                <option value="custom">custom</option>
              </select>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <Label htmlFor="plan-fee">{t('plans.feeAmount')}</Label>
              <Input id="plan-fee" type="number" step="0.01" dir="ltr" value={form.feeAmount} onChange={(e) => set('feeAmount', e.target.value)} />
            </div>
            <div>
              <Label htmlFor="plan-feeperiod">{t('plans.feePeriod')}</Label>
              <select id="plan-feeperiod" className={inputCls} value={form.feePeriod} onChange={(e) => set('feePeriod', e.target.value as typeof form.feePeriod)} disabled={!form.feeAmount}>
                <option value="monthly">monthly</option>
                <option value="quarterly">quarterly</option>
                <option value="yearly">yearly</option>
              </select>
            </div>
            <div>
              <Label htmlFor="plan-perf">{t('plans.performancePct')}</Label>
              <Input id="plan-perf" type="number" step="0.01" dir="ltr" value={form.performancePct} onChange={(e) => set('performancePct', e.target.value)} />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <Label htmlFor="plan-reports">{t('plans.reportFrequency')}</Label>
              <select id="plan-reports" className={inputCls} value={form.reportFrequency} onChange={(e) => set('reportFrequency', e.target.value as typeof form.reportFrequency)}>
                <option value="weekly">weekly</option>
                <option value="biweekly">biweekly</option>
                <option value="monthly">monthly</option>
              </select>
            </div>
            <div>
              <Label htmlFor="plan-sort">{t('plans.sortOrder')}</Label>
              <Input id="plan-sort" type="number" dir="ltr" value={form.sortOrder} onChange={(e) => set('sortOrder', e.target.value)} />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <Label htmlFor="plan-featAr">{t('plans.featuresAr')}</Label>
              <Textarea id="plan-featAr" rows={4} value={form.featuresAr} onChange={(e) => set('featuresAr', e.target.value)} />
            </div>
            <div>
              <Label htmlFor="plan-featEn">{t('plans.featuresEn')}</Label>
              <Textarea id="plan-featEn" dir="ltr" rows={4} value={form.featuresEn} onChange={(e) => set('featuresEn', e.target.value)} />
            </div>
          </div>

          <div className="flex flex-wrap gap-6">
            <label className="flex items-center gap-2 text-small text-foreground">
              <input type="checkbox" className="h-4 w-4 accent-[hsl(var(--primary))]" checked={form.isActive} onChange={(e) => set('isActive', e.target.checked)} />
              {t('plans.isActive')}
            </label>
            <label className="flex items-center gap-2 text-small text-foreground">
              <input type="checkbox" className="h-4 w-4 accent-[hsl(var(--primary))]" checked={form.isFeatured} onChange={(e) => set('isFeatured', e.target.checked)} />
              {t('plans.isFeatured')}
            </label>
          </div>
          <p className="text-xs text-muted-foreground">{t('plans.unpublishedNote')}</p>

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

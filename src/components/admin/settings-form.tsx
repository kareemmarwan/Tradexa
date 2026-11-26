'use client';

import * as React from 'react';
import { useTranslations } from 'next-intl';
import { useRouter } from '@/i18n/navigation';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';

const SETTING_KEYS = [
  'brand_name',
  'contact_email',
  'contact_phone',
  'contact_whatsapp',
  'footer_description',
  'social_x',
  'social_instagram',
  'social_linkedin',
] as const;

type SettingKey = (typeof SETTING_KEYS)[number];

export function SettingsForm({
  values,
}: {
  values: Record<SettingKey, { ar: string; en: string }>;
}) {
  const t = useTranslations('admin');
  const tc = useTranslations('common');
  const router = useRouter();
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [state, setState] = React.useState(values);

  function set(key: SettingKey, lang: 'ar' | 'en', value: string) {
    setState((s) => ({ ...s, [key]: { ...s[key], [lang]: value } }));
  }

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    setBusy(true);
    const res = await fetch('/api/admin/settings', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        entries: SETTING_KEYS.map((key) => ({
          key,
          valueAr: state[key].ar,
          valueEn: state[key].en,
        })),
      }),
    });
    setBusy(false);
    if (res.ok) {
      toast.success(t('settings.saved'));
      router.refresh();
    } else {
      const body = (await res.json().catch(() => ({}))) as { error?: string };
      setError(body.error ?? tc('errors.generic'));
    }
  }

  const fieldCls =
    'h-11 w-full rounded-xl border border-input bg-card px-3 text-body text-foreground';

  const contactFields: { key: SettingKey; label: string; ltr?: boolean; textarea?: boolean }[] = [
    { key: 'brand_name', label: t('settings.brandName') },
    { key: 'contact_email', label: t('settings.contactEmail'), ltr: true },
    { key: 'contact_phone', label: t('settings.contactPhone'), ltr: true },
    { key: 'contact_whatsapp', label: t('settings.contactWhatsapp'), ltr: true },
    { key: 'footer_description', label: t('settings.footerDescription'), textarea: true },
  ];

  const socialFields: { key: SettingKey; label: string }[] = [
    { key: 'social_x', label: 'X (Twitter)' },
    { key: 'social_instagram', label: 'Instagram' },
    { key: 'social_linkedin', label: 'LinkedIn' },
  ];

  return (
    <form onSubmit={submit} className="flex flex-col gap-6" noValidate>
      {error && <p className="rounded-lg bg-destructive/10 p-3 text-small text-destructive">{error}</p>}

      <div className="flex flex-col gap-4">
        {contactFields.map(({ key, label, ltr, textarea }) => (
          <div key={key}>
            <Label>{label}</Label>
            <div className="mt-1.5 grid gap-3 sm:grid-cols-2">
              {textarea ? (
                <>
                  <Textarea rows={2} dir="rtl" value={state[key].ar} onChange={(e) => set(key, 'ar', e.target.value)} aria-label={`${label} (AR)`} />
                  <Textarea rows={2} dir="ltr" value={state[key].en} onChange={(e) => set(key, 'en', e.target.value)} aria-label={`${label} (EN)`} />
                </>
              ) : (
                <>
                  <Input className={fieldCls} dir="rtl" value={state[key].ar} onChange={(e) => set(key, 'ar', e.target.value)} aria-label={`${label} (AR)`} />
                  <Input className={fieldCls} dir={ltr ? 'ltr' : 'rtl'} value={state[key].en} onChange={(e) => set(key, 'en', e.target.value)} aria-label={`${label} (EN)`} />
                </>
              )}
            </div>
          </div>
        ))}
      </div>

      <div>
        <p className="text-body font-semibold text-foreground">{t('settings.social')}</p>
        <div className="mt-3 flex flex-col gap-4">
          {socialFields.map(({ key, label }) => (
            <div key={key}>
              <Label>{label}</Label>
              <div className="mt-1.5 grid gap-3 sm:grid-cols-2">
                <Input className={fieldCls} dir="ltr" value={state[key].ar} onChange={(e) => set(key, 'ar', e.target.value)} aria-label={`${label} (AR)`} />
                <Input className={fieldCls} dir="ltr" value={state[key].en} onChange={(e) => set(key, 'en', e.target.value)} aria-label={`${label} (EN)`} />
              </div>
            </div>
          ))}
        </div>
      </div>

      <Button type="submit" loading={busy} className="w-fit">
        {tc('save')}
      </Button>
    </form>
  );
}

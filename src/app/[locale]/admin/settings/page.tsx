import { setRequestLocale, getTranslations } from 'next-intl/server';
import { requireAdmin } from '@/lib/auth/session';
import { getSiteSettings } from '@/lib/data/settings';
import { SettingsForm } from '@/components/admin/settings-form';
import { routing } from '@/i18n/routing';

export const dynamic = 'force-dynamic';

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

export default async function AdminSettingsPage({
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

  const settings = await getSiteSettings();
  const values = Object.fromEntries(
    SETTING_KEYS.map((key) => {
      const row = settings.find((s) => s.key === key);
      return [key, { ar: row?.value_ar ?? '', en: row?.value_en ?? '' }];
    })
  ) as Record<SettingKey, { ar: string; en: string }>;

  return (
    <div className="flex flex-col gap-6">
      <header>
        <h1 className="text-heading-1 text-foreground">{t('settings.title')}</h1>
        <p className="mt-1 text-small text-muted-foreground">{t('settings.subtitle')}</p>
      </header>

      <div className="rounded-2xl border border-white/[0.06] bg-card p-5">
        <SettingsForm values={values} />
      </div>
    </div>
  );
}
import { cache } from 'react';
import { createClient } from '@/lib/supabase/server';
import type { SiteSetting } from '@/types/database';
import { BRAND } from '@/config/brand';

export const getSiteSettings = cache(async (): Promise<SiteSetting[]> => {
  const supabase = createClient();
  const { data } = await supabase.from('site_settings').select('*');
  return data ?? [];
});

export function settingValue(
  settings: SiteSetting[],
  key: string,
  locale: string
): string {
  const row = settings.find((s) => s.key === key);
  if (!row) return '';
  return ((locale === 'en' ? row.value_en : row.value_ar) || '').trim();
}

/** Brand name: DB setting (admin-managed) wins over the central config. */
export function brandName(settings: SiteSetting[], locale: string): string {
  return settingValue(settings, 'brand_name', locale) || BRAND.name;
}

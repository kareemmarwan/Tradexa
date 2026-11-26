/**
 * Central brand configuration — the single source of truth for the
 * platform name and identity. Change values here and they propagate
 * everywhere (header, footer, SEO, emails, favicon).
 *
 * The name below is a PLACEHOLDER chosen to avoid reusing the retired
 * NEXORA brand. It is not final commercial branding and may be replaced
 * at any time by editing this file only.
 */
export const BRAND = {
  name: 'Tradexa',
  nameEn: 'Tradexa',
  taglineAr: 'إدارة حسابات التداول',
  taglineEn: 'Trading Account Management',
  descriptionAr:
    'منصة لإدارة حسابات التداول (الذهب، الفضة، والعقود) مع لوحة متابعة واضحة للأداء والسجل المالي والطلبات.',
  descriptionEn:
    'Trading account management platform (gold, silver and contracts) with a clear dashboard for performance, financial history and requests.',
  /** Only ONE service is offered in phase 1. */
  serviceNameAr: 'إدارة حسابات التداول',
  serviceNameEn: 'Trading Account Management',
} as const;

export type Brand = typeof BRAND;

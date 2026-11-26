import { getTranslations, setRequestLocale } from 'next-intl/server';
import { Link } from '@/i18n/navigation';
import { Mail, Phone, Twitter, Instagram, Linkedin } from 'lucide-react';
import { Logo } from '@/components/brand/logo';
import { getSiteSettings, settingValue, brandName } from '@/lib/data/settings';

/* WhatsApp glyph drawn in lucide style (stroke-based, 24x24). */
const WHATSAPP_PATHS = [
  'M3 21l1.65 -3.8a9 9 0 1 1 3.4 2.9l-5.05 .9',
  'M9 10a.5 .5 0 0 0 1 0v-1a.5 .5 0 0 0 -1 0v1a5 5 0 0 0 5 5h1a.5 .5 0 0 0 0 -1h-1a.5 .5 0 0 0 0 1',
] as const;

export async function Footer({ locale }: { locale: string }) {
  setRequestLocale(locale);
  const t = await getTranslations('footer');
  const tc = await getTranslations('common');
  const th = await getTranslations('home');
  const year = new Date().getFullYear();

  // Admin-managed settings (fall back to i18n when unset).
  const settings = await getSiteSettings();
  const name = brandName(settings, locale);
  const description = settingValue(settings, 'footer_description', locale) || t('description');
  const contactEmail = settingValue(settings, 'contact_email', locale) || t('contactEmail');
  const contactPhone = settingValue(settings, 'contact_phone', locale) || t('contactPhone');
  const whatsappRaw = settingValue(settings, 'contact_whatsapp', locale);

  function parseWhatsapp(raw: string): { href: string; display: string } | null {
    const value = raw.trim();
    if (!value) return null;
    if (/^https?:\/\//i.test(value)) {
      const m = value.match(/wa\.me\/(\+?\d{8,})/i);
      if (m) return { href: m[0], display: m[1]!.startsWith('+') ? m[1]! : `+${m[1]!}` };
      return null;
    }
    const digits = value.replace(/\D/g, '');
    if (digits.length < 8) return null;
    return { href: `https://wa.me/${digits}`, display: `+${digits}` };
  }
  const whatsapp = parseWhatsapp(whatsappRaw);
  const phoneHref = `tel:${contactPhone.replace(/\D/g, '')}`;

  const socials = (
    [
      { key: 'social_x', label: 'X', Icon: Twitter },
      { key: 'social_instagram', label: 'Instagram', Icon: Instagram },
      { key: 'social_linkedin', label: 'LinkedIn', Icon: Linkedin },
    ] as const
  ).filter((item) => settingValue(settings, item.key, locale).length > 0);

  const platformLinks = [
    { href: '/#how', label: th('howTitle') },
    { href: '/#plans', label: tc('plans') },
    { href: '/#faq', label: tc('faq') },
    { href: '/register', label: tc('register') },
  ];

  const legalLinks = [
    { href: '/legal/privacy', label: t('privacyPolicy') },
    { href: '/legal/terms', label: t('termsOfService') },
    { href: '/legal/risk', label: t('riskDisclosure') },
  ];

  return (
    <footer className="relative overflow-hidden bg-navy">
      <div className="absolute inset-0 grid-pattern opacity-[0.03]" />

      <div className="container relative">
        <div className="grid gap-10 py-16 md:grid-cols-2 lg:grid-cols-4 lg:gap-12">
          {/* Brand */}
          <div className="lg:col-span-1">
            <Link href="/" aria-label={name} className="mb-5 inline-block">
              <Logo tone="onDark" showTagline size="md" />
            </Link>
            <p className="text-body mb-6 max-w-xs text-white/40">{description}</p>

            {socials.length > 0 && (
              <div className="flex items-center gap-2">
                {socials.map(({ key, label, Icon }) => (
                  <a
                    key={key}
                    href={settingValue(settings, key, locale)}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={label}
                    className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/[0.06] text-white/30 transition-all duration-200 hover:border-white/[0.12] hover:text-white/70"
                  >
                    <Icon className="h-4 w-4" aria-hidden="true" />
                  </a>
                ))}
              </div>
            )}
          </div>

          {/* Platform links */}
          <nav aria-label={t('quickLinks')}>
            <h3 className="text-label mb-4 uppercase tracking-wider text-white/50">
              {t('platform')}
            </h3>
            <ul className="flex flex-col gap-2.5">
              {platformLinks.map(({ href, label }) => (
                <li key={href}>
                  <Link
                    href={href}
                    className="group inline-flex items-center gap-2 text-body text-white/40 transition-colors duration-200 hover:text-white/80"
                  >
                    <span className="h-px w-0 bg-primary/50 transition-all duration-300 group-hover:w-3" />
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          {/* Legal */}
          <div>
            <h3 className="text-label mb-4 uppercase tracking-wider text-white/50">
              {t('legal')}
            </h3>
            <ul className="flex flex-col gap-2.5">
              {legalLinks.map(({ href, label }) => (
                <li key={href}>
                  <Link
                    href={href}
                    className="group inline-flex items-center gap-2 text-body text-white/40 transition-colors duration-200 hover:text-white/80"
                  >
                    <span className="h-px w-0 bg-accent/50 transition-all duration-300 group-hover:w-3" />
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Contact */}
          <div>
            <h3 className="text-label mb-4 uppercase tracking-wider text-white/50">
              {t('contactUs')}
            </h3>
            <div dir="ltr" className="flex flex-wrap items-center gap-x-6 gap-y-3">
              {whatsapp && (
                <a
                  href={whatsapp.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="WhatsApp"
                  className="group inline-flex items-center gap-2.5 text-body text-white/40 transition-colors duration-200 hover:text-white/80"
                >
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className="lucide h-4 w-4 text-white/30"
                    aria-hidden="true"
                  >
                    {WHATSAPP_PATHS.map((d) => (
                      <path key={d} d={d} />
                    ))}
                  </svg>
                  <span>{whatsapp.display}</span>
                </a>
              )}
              <a
                href={phoneHref}
                className="group inline-flex items-center gap-2.5 text-body text-white/40 transition-colors duration-200 hover:text-white/80"
                aria-label={t('contactPhone')}
              >
                <Phone className="h-4 w-4 text-white/30" aria-hidden="true" />
                <span>{contactPhone}</span>
              </a>
              <a
                href={`mailto:${contactEmail}`}
                className="group inline-flex items-center gap-2.5 text-body text-white/40 transition-colors duration-200 hover:text-white/80"
                aria-label={t('contactUs')}
              >
                <Mail className="h-4 w-4 text-white/30" aria-hidden="true" />
                <span>{contactEmail}</span>
              </a>
            </div>
          </div>
        </div>

        {/* Disclaimer */}
        <div className="border-t border-white/[0.06] py-6">
          <p className="text-small text-white/30">{t('disclaimer')}</p>
          <p className="mt-1 text-small text-white/25">{t('notLicensed')}</p>
        </div>

        {/* Bottom Bar */}
        <div className="border-t border-white/[0.06] py-5">
          <div className="flex flex-col items-center justify-between gap-3 md:flex-row">
            <p className="text-[12px] text-white/25">
              © {year} {name} — {t('rights')}
            </p>
            <div className="flex items-center gap-5">
              {legalLinks.map(({ href, label }) => (
                <Link
                  key={href}
                  href={href}
                  className="text-[12px] text-white/25 transition-colors hover:text-white/50"
                >
                  {label}
                </Link>
              ))}
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}

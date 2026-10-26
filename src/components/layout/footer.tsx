import { getTranslations, setRequestLocale } from 'next-intl/server';
import { Link } from '@/i18n/navigation';
import { Mail, Phone, Twitter, Instagram, Linkedin, Github, Facebook } from 'lucide-react';
import { Logo } from '@/components/brand/logo';
import { getSiteSettings } from '@/lib/data/content';

const WHATSAPP_PATH =
  'M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.99 2.9a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z';

export async function Footer({ locale }: { locale: string }) {
  setRequestLocale(locale);
  const t = await getTranslations('footer');
  const tc = await getTranslations('common');
  const year = new Date().getFullYear();

  // Admin-managed settings (fall back to i18n when unset).
  const settings = await getSiteSettings();
  const settingMap = new Map(settings.map((row) => [row.key, row]));
  function setting(key: string): string {
    const row = settingMap.get(key);
    if (!row) return '';
    return ((locale === 'en' ? row.value_en : row.value_ar) || '').trim();
  }

  const description = setting('footer_description') || t('description');
  const contactEmail = setting('contact_email') || t('contactEmail');
  const contactPhone = setting('contact_phone') || t('contactPhone');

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
  const customWhatsapp = parseWhatsapp(setting('contact_whatsapp'));
  const phoneWhatsapp = parseWhatsapp(contactPhone);
  const whatsapp = customWhatsapp ?? phoneWhatsapp;
  // Show a separate call-to-number row only when an admin-set WhatsApp number differs from the phone.
  const showPhoneRow = !!customWhatsapp && !!phoneWhatsapp && customWhatsapp.display !== phoneWhatsapp.display;
  const phoneHref = `tel:${contactPhone.replace(/\D/g, '')}`;

  const socials = (
    [
      { key: 'social_x', label: 'X', Icon: Twitter },
      { key: 'social_instagram', label: 'Instagram', Icon: Instagram },
      { key: 'social_linkedin', label: 'LinkedIn', Icon: Linkedin },
      { key: 'social_github', label: 'GitHub', Icon: Github },
      { key: 'social_facebook', label: 'Facebook', Icon: Facebook },
    ] as const
  ).filter((item) => setting(item.key).length > 0);

  const quickLinks = [
    { href: '/', label: tc('home') },
    { href: '/services', label: tc('services') },
    { href: '/docs', label: t('docsTitle') },
    { href: '/orders', label: tc('checkout') },
  ];

  const serviceLinks = [
    { href: '/services', label: t('service1') },
    { href: '/services', label: t('service2') },
    { href: '/services', label: t('service3') },
    { href: '/services', label: t('service4') },
  ];

  return (
    <footer className="relative overflow-hidden bg-navy">
      {/* Background */}
      <div className="absolute inset-0 grid-pattern opacity-[0.03]" />

      <div className="container relative">
        {/* Main Footer */}
        <div className="grid gap-10 py-16 md:grid-cols-2 lg:grid-cols-4 lg:gap-12">
          {/* Brand */}
          <div className="lg:col-span-1">
            <Link href="/" aria-label={tc('shortName')} className="inline-block mb-5">
              <Logo tone="onDark" showTagline size="md" />
            </Link>
            <p className="text-body text-white/40 mb-6 max-w-xs">{description}</p>

            {/* Social */}
            {socials.length > 0 && (
              <div className="flex items-center gap-2">
                {socials.map(({ key, label, Icon }) => (
                  <a
                    key={key}
                    href={setting(key)}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={label}
                    className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/[0.06] text-white/30 hover:text-white/70 hover:border-white/[0.12] transition-all duration-200"
                  >
                    <Icon className="h-4 w-4" aria-hidden="true" />
                  </a>
                ))}
              </div>
            )}
          </div>

          {/* Quick Links */}
          <nav aria-label={t('quickLinks')}>
            <h3 className="text-label text-white/50 uppercase tracking-wider mb-4">{t('quickLinks')}</h3>
            <ul className="flex flex-col gap-2.5">
              {quickLinks.map(({ href, label }) => (
                <li key={href}>
                  <Link
                    href={href}
                    className="group inline-flex items-center gap-2 text-body text-white/40 hover:text-white/80 transition-colors duration-200"
                  >
                    <span className="h-px w-0 bg-primary/50 group-hover:w-3 transition-all duration-300" />
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          {/* Services */}
          <div>
            <h3 className="text-label text-white/50 uppercase tracking-wider mb-4">{tc('services')}</h3>
            <ul className="flex flex-col gap-2.5">
              {serviceLinks.map(({ href, label }) => (
                <li key={label}>
                  <Link
                    href={href}
                    className="group inline-flex items-center gap-2 text-body text-white/40 hover:text-white/80 transition-colors duration-200"
                  >
                    <span className="h-px w-0 bg-accent/50 group-hover:w-3 transition-all duration-300" />
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Contact — fixed horizontal row: WhatsApp left, email right (both locales). */}
          <div>
            <h3 className="text-label text-white/50 uppercase tracking-wider mb-4">{t('contactUs')}</h3>
            <div dir="ltr" className="flex flex-wrap items-center gap-x-6 gap-y-3">
              {whatsapp && (
                <a
                  href={whatsapp.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="WhatsApp"
                  className="group inline-flex items-center gap-2.5 text-body text-white/40 hover:text-white/80 transition-colors duration-200"
                >
                  <svg viewBox="0 0 24 24" fill="currentColor" className="h-4 w-4 text-white/30 group-hover:text-white/70 transition-colors duration-200" aria-hidden="true">
                    <path d={WHATSAPP_PATH} />
                  </svg>
                  <span>{whatsapp.display}</span>
                </a>
              )}
              {showPhoneRow && (
                <a
                  href={phoneHref}
                  className="group inline-flex items-center gap-2.5 text-body text-white/40 hover:text-white/80 transition-colors duration-200"
                  aria-label={t('contactPhone')}
                >
                  <Phone className="h-4 w-4 text-white/30" aria-hidden="true" />
                  <span>{contactPhone}</span>
                </a>
              )}
              <a
                href={`mailto:${contactEmail}`}
                className="group inline-flex items-center gap-2.5 text-body text-white/40 hover:text-white/80 transition-colors duration-200"
                aria-label={t('contactEmail')}
              >
                <Mail className="h-4 w-4 text-white/30" aria-hidden="true" />
                <span>{contactEmail}</span>
              </a>
            </div>
          </div>
        </div>

        {/* Newsletter */}
        <div className="border-t border-white/[0.06] py-8">
          <div className="flex flex-col md:flex-row items-center justify-between gap-5">
            <div>
              <h3 className="text-body font-medium text-white/70 mb-0.5">{t('newsletterTitle')}</h3>
              <p className="text-small text-white/30">{t('newsletterDesc')}</p>
            </div>
            <div className="flex w-full md:w-auto gap-2">
              <input
                type="email"
                placeholder={t('newsletterPlaceholder')}
                className="flex-1 md:w-64 h-10 px-4 rounded-lg bg-white/[0.04] border border-white/[0.08] text-white placeholder:text-white/20 text-[13px] focus:outline-none focus:border-primary/40 transition-all duration-200"
              />
              <button className="h-10 px-5 rounded-lg bg-gradient-to-r from-[#30C0F0] to-[#9048F0] text-white text-[13px] font-bold hover:brightness-110 transition-all duration-200">
                {t('newsletterCta')}
              </button>
            </div>
          </div>
        </div>

        {/* Bottom Bar */}
        <div className="border-t border-white/[0.06] py-5">
          <div className="flex flex-col md:flex-row items-center justify-between gap-3">
            <p className="text-[12px] text-white/25">
              © {year} {tc('appName')} — {t('rights')}
            </p>
            <div className="flex items-center gap-5">
              {[t('privacyPolicy'), t('termsOfService'), t('cookiePolicy')].map((item) => (
                <Link
                  key={item}
                  href="/"
                  className="text-[12px] text-white/25 hover:text-white/50 transition-colors"
                >
                  {item}
                </Link>
              ))}
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}
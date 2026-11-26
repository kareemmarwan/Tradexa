import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { Link } from '@/i18n/navigation';
import { FileWarning } from 'lucide-react';
import { LEGAL_DOCS } from '@/lib/data/legal';
import { routing } from '@/i18n/routing';

const VALID_SLUGS = ['privacy', 'terms', 'risk'] as const;

export async function generateMetadata({
  params,
}: {
  params: { locale: string; doc: string };
}): Promise<Metadata> {
  const doc = LEGAL_DOCS.find((d) => d.slug === params.doc);
  if (!doc) return {};
  return {
    title: params.locale === 'en' ? doc.titleEn : doc.titleAr,
  };
}

export function generateStaticParams() {
  return routing.locales.flatMap((locale) =>
    VALID_SLUGS.map((doc) => ({ locale, doc }))
  );
}

export default async function LegalDocPage({
  params,
}: {
  params: { locale: string; doc: string };
}) {
  const locale = routing.locales.includes(params.locale as 'ar' | 'en')
    ? (params.locale as 'ar' | 'en')
    : routing.defaultLocale;
  setRequestLocale(locale);

  const doc = LEGAL_DOCS.find((d) => d.slug === params.doc);
  if (!doc) notFound();

  const t = await getTranslations('legal');
  const isAr = locale === 'ar';
  const title = isAr ? doc.titleAr : doc.titleEn;
  const sections = isAr ? doc.sectionsAr : doc.sectionsEn;
  const updated = isAr ? doc.updatedAr : doc.updatedEn;
  const draftBadge = t('privacyDraftBadge');

  return (
    <article className="container max-w-3xl py-12 sm:py-16">
      <header className="mb-8">
        <h1 className="text-heading-1 text-foreground">{title}</h1>
        <p className="mt-2 flex items-center gap-2 text-small text-muted-foreground">
          <FileWarning className="h-4 w-4 text-warning" aria-hidden="true" />
          {draftBadge}
        </p>
      </header>

      <div className="flex flex-col gap-6">
        {sections.map((section, i) => (
          <section key={i} className="rounded-2xl border border-white/[0.06] bg-card p-6">
            {section.heading && (
              <h2 className="text-heading-3 mb-2 text-foreground">{section.heading}</h2>
            )}
            <p className="text-body leading-relaxed text-foreground/80">{section.body}</p>
          </section>
        ))}
      </div>

      <p className="mt-6 text-small text-muted-foreground">
        {t('updated')}: {updated}
      </p>

      <nav aria-label={t('termsTitle')} className="mt-10 flex flex-wrap gap-3">
        {LEGAL_DOCS.filter((d) => d.slug !== doc.slug).map((other) => (
          <Link
            key={other.slug}
            href={`/legal/${other.slug}`}
            className="rounded-xl border border-white/[0.1] bg-white/[0.04] px-4 py-2 text-small text-foreground/80 transition-colors hover:border-white/25 hover:text-foreground"
          >
            {isAr ? other.titleAr : other.titleEn}
          </Link>
        ))}
      </nav>
    </article>
  );
}

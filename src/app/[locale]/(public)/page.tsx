import { getTranslations, setRequestLocale } from 'next-intl/server';
import { Link } from '@/i18n/navigation';
import {
  UserPlus,
  Layers,
  FileSpreadsheet,
  ShieldCheck,
  Activity,
  Headphones,
  LineChart,
  Wallet,
  ClipboardList,
  Coins,
  ArrowLeft,
  ArrowRight,
  ShieldAlert,
} from 'lucide-react';
import { Accordion } from '@/components/ui/accordion';
import { ScrollReveal } from '@/components/ui/scroll-reveal';
import { SectionTitle } from '@/components/landing/section-title';
import { PlanCard } from '@/components/plans/plan-card';
import { DashboardDemo } from '@/components/landing/dashboard-demo';
import { ReviewStars } from '@/components/landing/review-stars';
import { getActivePlans, getApprovedReviews } from '@/lib/data/plans';
import { routing } from '@/i18n/routing';
import { formatDate } from '@/lib/utils/format';

export default async function Home({
  params,
}: {
  params: { locale: string };
}) {
  const locale = routing.locales.includes(params.locale as 'ar' | 'en')
    ? (params.locale as 'ar' | 'en')
    : routing.defaultLocale;
  setRequestLocale(locale);

  const t = await getTranslations();
  const Arrow = locale === 'ar' ? ArrowLeft : ArrowRight;
  const plans = await getActivePlans();
  const reviews = await getApprovedReviews();

  const howSteps = [
    { icon: UserPlus, title: t('home.howStep1Title'), desc: t('home.howStep1Desc') },
    { icon: Layers, title: t('home.howStep2Title'), desc: t('home.howStep2Desc') },
    { icon: FileSpreadsheet, title: t('home.howStep3Title'), desc: t('home.howStep3Desc') },
    { icon: ShieldCheck, title: t('home.howStep4Title'), desc: t('home.howStep4Desc') },
    { icon: Activity, title: t('home.howStep5Title'), desc: t('home.howStep5Desc') },
    { icon: LineChart, title: t('home.howStep6Title'), desc: t('home.howStep6Desc') },
  ];

  const features = [
    { icon: LineChart, title: t('home.feature1Title'), desc: t('home.feature1Desc') },
    { icon: Wallet, title: t('home.feature2Title'), desc: t('home.feature2Desc') },
    { icon: ClipboardList, title: t('home.feature3Title'), desc: t('home.feature3Desc') },
    { icon: Layers, title: t('home.feature4Title'), desc: t('home.feature4Desc') },
    { icon: Coins, title: t('home.feature5Title'), desc: t('home.feature5Desc') },
    { icon: Headphones, title: t('home.feature6Title'), desc: t('home.feature6Desc') },
  ];

  const faqItems = [1, 2, 3, 4, 5, 6].map((i) => ({
    id: `faq-${i}`,
    question: t(`faq.q${i}`),
    answer: t(`faq.a${i}`),
  }));

  return (
    <>
      {/* ═══ Hero ═══ */}
      <section className="relative overflow-hidden pb-16 pt-14 sm:pb-20 sm:pt-20">
        <div className="hero-orbs">
          <span className="hero-orb hero-orb-1" aria-hidden="true" />
          <span className="hero-orb hero-orb-2" aria-hidden="true" />
        </div>
        <div className="hero-grid absolute inset-0" aria-hidden="true" />

        <div className="container relative">
          <div className="mx-auto max-w-3xl text-center">
            <ScrollReveal>
              <p className="mb-5 inline-flex items-center gap-2 rounded-full border border-primary/25 bg-primary/[0.08] px-4 py-1.5 text-small font-semibold text-primary">
                <Coins className="h-4 w-4" aria-hidden="true" />
                {t('home.badge')}
              </p>
            </ScrollReveal>

            <ScrollReveal delay={0.08}>
              <h1 className="text-display text-balance text-foreground">
                {t('home.heroTitle')}
              </h1>
            </ScrollReveal>

            <ScrollReveal delay={0.16}>
              <p className="mx-auto mt-5 max-w-2xl text-body-lg text-muted-foreground">
                {t('home.heroSubtitle')}
              </p>
            </ScrollReveal>

            <ScrollReveal delay={0.24}>
              <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
                <Link
                  href="/#plans"
                  className="tap-target inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#C9A24B] to-[#E9C97D] px-6 text-sm font-bold text-navy shadow-glow-sm transition-all hover:brightness-110 active:scale-[0.98] sm:w-auto"
                >
                  {t('home.heroCta1')}
                  <Arrow className="h-4 w-4" aria-hidden="true" />
                </Link>
                <Link
                  href="/register"
                  className="tap-target inline-flex h-12 w-full items-center justify-center rounded-xl border border-white/[0.12] bg-white/[0.04] px-6 text-sm font-semibold text-foreground transition-all hover:border-white/25 hover:bg-white/[0.08] sm:w-auto"
                >
                  {t('home.heroCta2')}
                </Link>
              </div>
              <p className="mt-4 text-small text-muted-foreground">{t('home.heroNote')}</p>
            </ScrollReveal>
          </div>
        </div>
      </section>

      {/* ═══ How it works ═══ */}
      <section id="how" className="section-tint scroll-mt-20 border-y border-white/[0.04] py-16 sm:py-20">
        <div className="container">
          <SectionTitle title={t('home.howTitle')} subtitle={t('home.howSubtitle')} />
          <ol className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {howSteps.map((step, i) => (
              <ScrollReveal key={i} delay={i * 0.05}>
                <li className="feature-card relative h-full">
                  <span
                    className="absolute end-5 top-5 font-mono text-3xl font-bold text-primary/15"
                    aria-hidden="true"
                  >
                    {i + 1}
                  </span>
                  <div className="feature-icon mb-4 flex h-11 w-11 items-center justify-center rounded-xl">
                    <step.icon className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <h3 className="text-heading-3 text-foreground">{step.title}</h3>
                  <p className="mt-2 text-small text-muted-foreground">{step.desc}</p>
                </li>
              </ScrollReveal>
            ))}
          </ol>
        </div>
      </section>

      {/* ═══ Features ═══ */}
      <section id="features" className="scroll-mt-20 py-16 sm:py-20">
        <div className="container">
          <SectionTitle title={t('home.featuresTitle')} subtitle={t('home.featuresSubtitle')} />
          <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {features.map((feature, i) => (
              <ScrollReveal key={i} delay={i * 0.05}>
                <div className="feature-card h-full">
                  <div className="feature-icon mb-4 flex h-11 w-11 items-center justify-center rounded-xl">
                    <feature.icon className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <h3 className="text-heading-3 text-foreground">{feature.title}</h3>
                  <p className="mt-2 text-small text-muted-foreground">{feature.desc}</p>
                </div>
              </ScrollReveal>
            ))}
          </div>
        </div>
      </section>

      {/* ═══ Plans ═══ */}
      <section id="plans" className="section-tint scroll-mt-20 border-y border-white/[0.04] py-16 sm:py-20">
        <div className="container">
          <SectionTitle title={t('home.plansTitle')} subtitle={t('home.plansSubtitle')} />
          {plans.length > 0 ? (
            <div className="mt-10 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {plans.map((plan, i) => (
                <ScrollReveal key={plan.id} delay={i * 0.06}>
                  <PlanCard plan={plan} locale={locale} />
                </ScrollReveal>
              ))}
            </div>
          ) : (
            <div className="mx-auto mt-8 max-w-xl rounded-2xl border border-dashed border-border px-6 py-10 text-center">
              <p className="text-body text-muted-foreground">{t('home.plansEmpty')}</p>
              <Link
                href={`/${locale === 'ar' ? 'ar' : 'en'}#faq`}
                className="mt-4 inline-flex text-small font-semibold text-primary hover:underline"
              >
                {t('common.contact')}
              </Link>
            </div>
          )}
          <p className="mt-8 text-center text-small text-muted-foreground">
            {t('common.dataInUsd')}
          </p>
        </div>
      </section>

      {/* ═══ Dashboard demo (labeled demo data) ═══ */}
      <section id="demo" className="scroll-mt-20 py-16 sm:py-20">
        <div className="container">
          <SectionTitle title={t('home.demoTitle')} subtitle={t('home.demoNote')} />
          <ScrollReveal delay={0.1}>
            <DashboardDemo />
          </ScrollReveal>
        </div>
      </section>

      {/* ═══ Reviews — only when approved ones exist ═══ */}
      {reviews.length > 0 && (
        <section id="reviews" className="section-tint scroll-mt-20 border-y border-white/[0.04] py-16 sm:py-20">
          <div className="container">
            <SectionTitle title={t('home.reviewsTitle')} subtitle={t('home.reviewsSubtitle')} />
            <div className="mt-10 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {reviews.slice(0, 6).map((review, i) => (
                <ScrollReveal key={review.id} delay={i * 0.05}>
                  <figure className="feature-card h-full">
                    <ReviewStars rating={review.rating} />
                    <blockquote className="mt-3 text-small text-foreground/85">
                      “{review.comment}”
                    </blockquote>
                    <figcaption className="mt-4 text-label text-muted-foreground">
                      {review.display_name || t('common.client')}
                      {' · '}
                      {formatDate(review.published_at ?? review.created_at, locale)}
                    </figcaption>
                  </figure>
                </ScrollReveal>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* ═══ FAQ ═══ */}
      <section id="faq" className="scroll-mt-20 py-16 sm:py-20">
        <div className="container">
          <SectionTitle title={t('home.faqTitle')} subtitle={t('home.faqSubtitle')} />
          <div className="mx-auto mt-10 max-w-3xl">
            <Accordion items={faqItems} />
            <div className="mt-6 flex items-start gap-2 rounded-xl border border-warning/20 bg-warning/[0.06] p-4">
              <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-warning" aria-hidden="true" />
              <p className="text-small text-foreground/80">{t('faq.a6')}</p>
            </div>
          </div>
        </div>
      </section>

      {/* ═══ CTA ═══ */}
      <section className="section-tint border-t border-white/[0.04] py-16 sm:py-20">
        <div className="container">
          <div className="mx-auto max-w-2xl rounded-3xl border border-primary/20 bg-card p-8 text-center shadow-elevated sm:p-12">
            <h2 className="text-heading-1 text-foreground">{t('home.ctaTitle')}</h2>
            <p className="mt-3 text-body text-muted-foreground">{t('home.ctaSubtitle')}</p>
            <div className="mt-7 flex flex-col items-center justify-center gap-3 sm:flex-row">
              <Link
                href="/register"
                className="tap-target inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#C9A24B] to-[#E9C97D] px-6 text-sm font-bold text-navy shadow-glow-sm transition-all hover:brightness-110 active:scale-[0.98] sm:w-auto"
              >
                {t('home.ctaButton')}
                <Arrow className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link
                href="/login"
                className="tap-target inline-flex h-12 w-full items-center justify-center rounded-xl border border-white/[0.12] bg-white/[0.04] px-6 text-sm font-semibold text-foreground transition-all hover:border-white/25 hover:bg-white/[0.08] sm:w-auto"
              >
                {t('home.ctaLogin')}
              </Link>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}

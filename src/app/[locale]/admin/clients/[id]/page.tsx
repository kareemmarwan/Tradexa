import { setRequestLocale, getTranslations } from 'next-intl/server';
import { notFound } from 'next/navigation';
import { Link } from '@/i18n/navigation';
import { requireAdmin } from '@/lib/auth/session';
import { getAdminClientDetail } from '@/lib/data/admin';
import { StatusBadge } from '@/components/shared/status-badge';
import { formatDate, formatDateTime, formatNumber } from '@/lib/utils/format';
import { routing } from '@/i18n/routing';

export const dynamic = 'force-dynamic';

export default async function AdminClientDetailPage({
  params,
}: {
  params: { locale: string; id: string };
}) {
  const locale = routing.locales.includes(params.locale as 'ar' | 'en')
    ? (params.locale as 'ar' | 'en')
    : routing.defaultLocale;
  setRequestLocale(locale);
  await requireAdmin(locale);
  const t = await getTranslations('admin');
  const ts = await getTranslations('status');
  const td = await getTranslations('dashboard');

  const detail = await getAdminClientDetail(params.id);
  if (!detail.profile) notFound();
  const { profile, subscriptions, accounts, requests, entries } = detail;

  function entryLabel(type: string): string {
    return td(`finance.entryType${type.split('_').map((p) => p[0]?.toUpperCase() + p.slice(1)).join('')}`);
  }

  return (
    <div className="flex flex-col gap-6">
      <Link href="/admin/clients" className="inline-flex w-fit text-small font-semibold text-primary hover:underline">
        â†گ {t('clientsDetail.backToList')}
      </Link>

      <header className="rounded-2xl border border-white/[0.06] bg-card p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 className="text-heading-1 text-foreground">
              {profile.full_name || profile.email}
            </h1>
            <p dir="ltr" className="mt-1 text-small text-muted-foreground">{profile.email}</p>
          </div>
          <span
            className={
              profile.role === 'admin'
                ? 'rounded-full border border-primary/30 bg-primary/10 px-2.5 py-0.5 text-label font-semibold text-primary'
                : 'rounded-full border border-border bg-muted/40 px-2.5 py-0.5 text-label text-muted-foreground'
            }
          >
            {profile.role === 'admin' ? 'admin' : 'customer'}
          </span>
        </div>
        <dl className="mt-4 grid gap-3 text-small sm:grid-cols-3">
          <div>
            <dt className="text-label text-muted-foreground">{t('clients.phone')}</dt>
            <dd dir="ltr" className="text-foreground">{profile.phone || 'â€”'}</dd>
          </div>
          <div>
            <dt className="text-label text-muted-foreground">{t('clients.businessName')}</dt>
            <dd className="text-foreground">{profile.business_name || 'â€”'}</dd>
          </div>
          <div>
            <dt className="text-label text-muted-foreground">{t('clients.joined')}</dt>
            <dd className="text-foreground">{formatDate(profile.created_at, locale)}</dd>
          </div>
        </dl>
      </header>

      {/* Subscriptions */}
      <section className="flex flex-col gap-3">
        <h2 className="text-heading-3 text-foreground">{t('clientsDetail.subscriptions')}</h2>
        {subscriptions.length === 0 ? (
          <p className="text-small text-muted-foreground">â€”</p>
        ) : (
          subscriptions.map((sub) => (
            <article key={sub.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/[0.06] bg-card p-4">
              <div>
                <p className="text-body font-semibold text-foreground">
                  {locale === 'ar' ? sub.plan_name_ar : sub.plan_name_en}
                </p>
                <p dir="ltr" className="text-small text-muted-foreground">
                  {sub.agreed_capital === null ? 'â€”' : `$${formatNumber(sub.agreed_capital, locale)}`}
                  {' آ· '}
                  {sub.start_date ? formatDate(sub.start_date, locale) : 'â€”'}
                </p>
              </div>
              <StatusBadge kind="subscription" status={sub.status} label={ts(`subscription.${sub.status}`)} />
            </article>
          ))
        )}
      </section>

      {/* Requests */}
      <section className="flex flex-col gap-3">
        <h2 className="text-heading-3 text-foreground">{t('clientsDetail.requests')}</h2>
        {requests.length === 0 ? (
          <p className="text-small text-muted-foreground">â€”</p>
        ) : (
          requests.map((req) => (
            <article key={req.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/[0.06] bg-card p-4">
              <div>
                <p className="text-body font-semibold text-foreground">
                  {locale === 'ar' ? req.management_plans?.name_ar : req.management_plans?.name_en || 'â€”'}
                </p>
                <p className="text-small text-muted-foreground">
                  {formatDate(req.created_at, locale)}
                  {req.requested_capital !== null ? ` آ· $${formatNumber(req.requested_capital, locale)}` : ''}
                </p>
              </div>
              <StatusBadge kind="subscriptionRequest" status={req.status} label={ts(`subscriptionRequest.${req.status}`)} />
            </article>
          ))
        )}
      </section>

      {/* Accounts */}
      <section className="flex flex-col gap-3">
        <h2 className="text-heading-3 text-foreground">{t('clientsDetail.accounts')}</h2>
        {accounts.length === 0 ? (
          <p className="text-small text-muted-foreground">â€”</p>
        ) : (
          accounts.map((acc) => (
            <article key={acc.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/[0.06] bg-card p-4">
              <div>
                <p className="text-body font-semibold text-foreground">
                  {acc.broker_name} <span dir="ltr" className="font-mono text-small text-muted-foreground">({acc.account_ref.slice(-4)})</span>
                </p>
                <p dir="ltr" className="text-small text-muted-foreground">
                  {acc.platform} آ· {acc.currency}
                </p>
              </div>
              <StatusBadge kind="account" status={acc.status} label={ts(`account.${acc.status}`)} />
            </article>
          ))
        )}
      </section>

      {/* Ledger entries */}
      <section className="flex flex-col gap-3">
        <h2 className="text-heading-3 text-foreground">{t('clientsDetail.finance')}</h2>
        {entries.length === 0 ? (
          <p className="text-small text-muted-foreground">â€”</p>
        ) : (
          entries.map((e) => (
            <article key={e.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/[0.06] bg-card p-4">
              <div>
                <p className="text-body font-semibold text-foreground">{entryLabel(e.type)}</p>
                <p className="text-small text-muted-foreground">{formatDateTime(e.posted_at, locale)}</p>
              </div>
              <p
                dir="ltr"
                className={
                  e.direction === 'credit'
                    ? 'font-mono text-body font-semibold text-success'
                    : 'font-mono text-body font-semibold text-destructive'
                }
              >
                {e.direction === 'credit' ? '+' : 'âˆ’'}${formatNumber(e.amount, locale)}
              </p>
            </article>
          ))
        )}
      </section>
    </div>
  );
}
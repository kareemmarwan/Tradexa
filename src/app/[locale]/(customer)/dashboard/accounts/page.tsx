import { setRequestLocale } from 'next-intl/server';
import { getTranslations } from 'next-intl/server';
import { Briefcase, ShieldCheck, Info } from 'lucide-react';
import { requireUser } from '@/lib/auth/session';
import { getMyTradingAccounts } from '@/lib/data/dashboard';
import { StatusBadge } from '@/components/shared/status-badge';
import { maskAccountRef } from '@/lib/finance';
import { formatDate } from '@/lib/utils/format';
import { routing } from '@/i18n/routing';

export const dynamic = 'force-dynamic';

export default async function DashboardAccountsPage({
  params,
}: {
  params: { locale: string };
}) {
  const locale = routing.locales.includes(params.locale as 'ar' | 'en')
    ? (params.locale as 'ar' | 'en')
    : routing.defaultLocale;
  setRequestLocale(locale);
  await requireUser(locale);
  const t = await getTranslations('dashboard');
  const tc = await getTranslations('common');
  const ts = await getTranslations('status');

  const accounts = await getMyTradingAccounts();

  return (
    <div className="flex flex-col gap-6">
      <header>
        <h1 className="text-heading-1 text-foreground">{t('accounts.title')}</h1>
        <p className="mt-1 text-small text-muted-foreground">{t('accounts.subtitle')}</p>
      </header>

      <div className="flex items-start gap-2 rounded-xl border border-primary/20 bg-primary/[0.05] p-3">
        <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
        <p className="text-small text-foreground/85">{t('accounts.noPasswordNote')}</p>
      </div>
      <div className="flex items-start gap-2 rounded-xl border border-white/[0.06] bg-muted/30 p-3">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
        <p className="text-small text-muted-foreground">{t('accounts.noMtConnection')}</p>
      </div>

      {accounts.length === 0 ? (
        <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-border px-6 py-14 text-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/10 text-primary">
            <Briefcase className="h-7 w-7" aria-hidden="true" />
          </div>
          <h2 className="text-lg font-semibold text-foreground">{t('accounts.title')}</h2>
          <p className="max-w-md text-sm text-muted-foreground">{t('accounts.empty')}</p>
        </div>
      ) : (
        <div className="grid gap-4">
          {accounts.map((account) => {
            const instruments = Array.isArray(account.instruments)
              ? (account.instruments as string[])
              : [];
            return (
              <article key={account.id} className="rounded-2xl border border-white/[0.06] bg-card p-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
                      <Briefcase className="h-5 w-5" aria-hidden="true" />
                    </div>
                    <div>
                      <p className="text-body font-semibold text-foreground">{account.broker_name}</p>
                      <p dir="ltr" className="font-mono text-small text-muted-foreground">
                        {maskAccountRef(account.account_ref)}
                      </p>
                    </div>
                  </div>
                  <StatusBadge
                    kind="account"
                    status={account.status}
                    label={ts(`account.${account.status}`)}
                  />
                </div>

                <dl className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  <div>
                    <dt className="text-label text-muted-foreground">{t('accounts.accountType')}</dt>
                    <dd className="text-small font-medium text-foreground">
                      {account.account_type === 'live' ? t('accounts.live') : t('accounts.demo')} آ·{' '}
                      {account.platform.toUpperCase()}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-label text-muted-foreground">{tc('currency')}</dt>
                    <dd dir="ltr" className="text-small font-medium text-foreground">
                      {account.currency}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-label text-muted-foreground">{t('accounts.instruments')}</dt>
                    <dd dir="ltr" className="text-small font-medium text-foreground">
                      {instruments.join(', ') || 'â€”'}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-label text-muted-foreground">{t('accounts.linkedAt')}</dt>
                    <dd className="text-small text-foreground">
                      {account.linked_at ? formatDate(account.linked_at, locale) : 'â€”'}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-label text-muted-foreground">{t('accounts.activatedAt')}</dt>
                    <dd className="text-small text-foreground">
                      {account.activated_at ? formatDate(account.activated_at, locale) : 'â€”'}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-label text-muted-foreground">{tc('plan')}</dt>
                    <dd className="text-small text-foreground">
                      {account.subscriptions
                        ? locale === 'ar'
                          ? account.subscriptions.plan_name_ar
                          : account.subscriptions.plan_name_en
                        : 'â€”'}
                    </dd>
                  </div>
                </dl>
                <p className="mt-3 text-small text-muted-foreground">{t('accounts.maskedHint')}</p>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
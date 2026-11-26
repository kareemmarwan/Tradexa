import { setRequestLocale, getTranslations } from 'next-intl/server';
import { Briefcase } from 'lucide-react';
import { requireAdmin } from '@/lib/auth/session';
import { getAdminAccounts } from '@/lib/data/admin';
import { StatusBadge } from '@/components/shared/status-badge';
import { formatDate } from '@/lib/utils/format';
import { routing } from '@/i18n/routing';

export const dynamic = 'force-dynamic';

export default async function AdminAccountsPage({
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
  const ts = await getTranslations('status');

  const accounts = await getAdminAccounts();
  const instruments = (value: unknown): string => {
    if (Array.isArray(value)) return value.join(', ');
    return 'â€”';
  };

  return (
    <div className="flex flex-col gap-6">
      <header>
        <h1 className="text-heading-1 text-foreground">{t('accounts.title')}</h1>
      </header>

      {accounts.length === 0 ? (
        <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-border px-6 py-14 text-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/10 text-primary">
            <Briefcase className="h-7 w-7" aria-hidden="true" />
          </div>
          <p className="text-sm text-muted-foreground">{t('accounts.empty')}</p>
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          {accounts.map((acc) => (
            <article key={acc.id} className="rounded-2xl border border-white/[0.06] bg-card p-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-body font-semibold text-foreground">
                    {acc.broker_name}{' '}
                    <span dir="ltr" className="font-mono text-small text-muted-foreground">
                      ({acc.account_ref.slice(-4)})
                    </span>
                  </p>
                  <p className="text-small text-muted-foreground">
                    {acc.profiles?.full_name || acc.user_id.slice(0, 8)}
                  </p>
                </div>
                <StatusBadge kind="account" status={acc.status} label={ts(`account.${acc.status}`)} />
              </div>

              <dl className="mt-3 grid gap-3 text-small sm:grid-cols-2 lg:grid-cols-4">
                <div>
                  <dt className="text-label text-muted-foreground">{t('accounts.accountType')}</dt>
                  <dd className="text-foreground">{acc.account_type}</dd>
                </div>
                <div>
                  <dt className="text-label text-muted-foreground">{t('accounts.platform')}</dt>
                  <dd dir="ltr" className="text-foreground">{acc.platform}</dd>
                </div>
                <div>
                  <dt className="text-label text-muted-foreground">{t('accounts.currency')}</dt>
                  <dd dir="ltr" className="text-foreground">{acc.currency}</dd>
                </div>
                <div>
                  <dt className="text-label text-muted-foreground">{t('accounts.instruments')}</dt>
                  <dd dir="ltr" className="text-foreground">{instruments(acc.instruments)}</dd>
                </div>
                <div>
                  <dt className="text-label text-muted-foreground">{t('accounts.subscription')}</dt>
                  <dd className="text-foreground">
                    {acc.subscriptions
                      ? locale === 'ar'
                        ? acc.subscriptions.plan_name_ar
                        : acc.subscriptions.plan_name_en
                      : 'â€”'}
                  </dd>
                </div>
                <div>
                  <dt className="text-label text-muted-foreground">{t('accounts.linkedAt')}</dt>
                  <dd className="text-foreground">
                    {acc.linked_at ? formatDate(acc.linked_at, locale) : 'â€”'}
                  </dd>
                </div>
                <div>
                  <dt className="text-label text-muted-foreground">{t('accounts.activatedAt')}</dt>
                  <dd className="text-foreground">
                    {acc.activated_at ? formatDate(acc.activated_at, locale) : 'â€”'}
                  </dd>
                </div>
              </dl>

              {acc.notes && (
                <p className="mt-3 rounded-lg bg-muted/40 p-3 text-small text-muted-foreground">
                  {acc.notes}
                </p>
              )}
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
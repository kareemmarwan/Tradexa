import { setRequestLocale, getTranslations } from 'next-intl/server';
import { Users } from 'lucide-react';
import { Link } from '@/i18n/navigation';
import { requireAdmin } from '@/lib/auth/session';
import { getAdminClients } from '@/lib/data/admin';
import { formatDate } from '@/lib/utils/format';
import { routing } from '@/i18n/routing';

export const dynamic = 'force-dynamic';

export default async function AdminClientsPage({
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
  const tc = await getTranslations('common');

  const clients = await getAdminClients();

  return (
    <div className="flex flex-col gap-6">
      <header>
        <h1 className="text-heading-1 text-foreground">{t('clients.title')}</h1>
      </header>

      {clients.length === 0 ? (
        <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-border px-6 py-14 text-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/10 text-primary">
            <Users className="h-7 w-7" aria-hidden="true" />
          </div>
          <p className="text-sm text-muted-foreground">{t('clients.empty')}</p>
        </div>
      ) : (
        <div className="grid gap-3 md:grid-cols-2">
          {clients.map((client) => (
            <article key={client.id} className="rounded-2xl border border-white/[0.06] bg-card p-5">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="truncate text-body font-semibold text-foreground">
                    {client.full_name || client.email}
                  </p>
                  <p dir="ltr" className="truncate text-small text-muted-foreground">
                    {client.email}
                  </p>
                </div>
                <span
                  className={
                    client.role === 'admin'
                      ? 'shrink-0 rounded-full border border-primary/30 bg-primary/10 px-2.5 py-0.5 text-label font-semibold text-primary'
                      : 'shrink-0 rounded-full border border-border bg-muted/40 px-2.5 py-0.5 text-label text-muted-foreground'
                  }
                >
                  {client.role === 'admin' ? 'admin' : 'customer'}
                </span>
              </div>

              <dl className="mt-3 grid gap-2 text-small sm:grid-cols-2">
                <div>
                  <dt className="text-label text-muted-foreground">{t('clients.phone')}</dt>
                  <dd dir="ltr" className="text-foreground">{client.phone || 'â€”'}</dd>
                </div>
                <div>
                  <dt className="text-label text-muted-foreground">{t('clients.joined')}</dt>
                  <dd className="text-foreground">{formatDate(client.created_at, locale)}</dd>
                </div>
              </dl>

              <div className="mt-4 border-t border-white/[0.06] pt-3">
                <Link
                  href={`/admin/clients/${client.id}`}
                  className="inline-flex text-small font-semibold text-primary hover:underline"
                >
                  {t('clients.view')}
                </Link>
              </div>
            </article>
          ))}
        </div>
      )}

      <p className="text-small text-muted-foreground">
        {tc('total')}: {clients.length}
      </p>
    </div>
  );
}
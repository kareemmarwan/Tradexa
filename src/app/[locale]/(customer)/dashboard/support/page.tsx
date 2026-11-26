import { setRequestLocale } from 'next-intl/server';
import { getTranslations } from 'next-intl/server';
import { Headphones } from 'lucide-react';
import { requireUser } from '@/lib/auth/session';
import { getMyTickets } from '@/lib/data/dashboard';
import { StatusBadge } from '@/components/shared/status-badge';
import { NewTicketButton } from '@/components/dashboard/ticket-forms';
import { Link } from '@/i18n/navigation';
import { formatDateTime } from '@/lib/utils/format';
import { routing } from '@/i18n/routing';

export const dynamic = 'force-dynamic';

export default async function DashboardSupportPage({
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

  const tickets = await getMyTickets();

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-heading-1 text-foreground">{t('support.title')}</h1>
          <p className="mt-1 text-small text-muted-foreground">{t('support.subtitle')}</p>
        </div>
        <NewTicketButton />
      </header>

      {tickets.length === 0 ? (
        <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-border px-6 py-14 text-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/10 text-primary">
            <Headphones className="h-7 w-7" aria-hidden="true" />
          </div>
          <p className="max-w-md text-sm text-muted-foreground">{t('support.empty')}</p>
        </div>
      ) : (
        <ul className="grid gap-2">
          {tickets.map((ticket) => (
            <li key={ticket.id}>
              <Link
                href={`/dashboard/support/${ticket.id}`}
                className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/[0.06] bg-card p-4 transition-colors hover:border-primary/30"
              >
                <div className="min-w-0">
                  <p className="truncate text-body font-semibold text-foreground">{ticket.subject}</p>
                  <p dir="ltr" className="font-mono text-small text-muted-foreground">
                    {ticket.ticket_number ?? ticket.id.slice(0, 8)}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-small text-muted-foreground">
                    {formatDateTime(ticket.updated_at, locale)}
                  </span>
                  <StatusBadge
                    kind="ticket"
                    status={ticket.status}
                    label={t(`support.statuses.${ticket.status}`)}
                  />
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
      <span className="sr-only">{tc('support')}</span>
    </div>
  );
}
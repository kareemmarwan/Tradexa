import { setRequestLocale, getTranslations } from 'next-intl/server';
import { Headphones } from 'lucide-react';
import { requireAdmin } from '@/lib/auth/session';
import { getAdminTickets } from '@/lib/data/admin';
import { StatusBadge } from '@/components/shared/status-badge';
import { ActionButton } from '@/components/admin/action-button';
import { formatDateTime } from '@/lib/utils/format';
import { routing } from '@/i18n/routing';

export const dynamic = 'force-dynamic';

export default async function AdminSupportPage({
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

  const tickets = await getAdminTickets();

  return (
    <div className="flex flex-col gap-6">
      <header>
        <h1 className="text-heading-1 text-foreground">{t('support.title')}</h1>
      </header>

      {tickets.length === 0 ? (
        <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-border px-6 py-14 text-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/10 text-primary">
            <Headphones className="h-7 w-7" aria-hidden="true" />
          </div>
          <p className="text-sm text-muted-foreground">{t('support.empty')}</p>
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          {tickets.map((ticket) => (
            <article key={ticket.id} className="rounded-2xl border border-white/[0.06] bg-card p-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-body font-semibold text-foreground">{ticket.subject}</p>
                  <p className="text-small text-muted-foreground">
                    {ticket.ticket_number || ticket.id.slice(0, 8)}
                    {' آ· '}
                    {ticket.profiles?.full_name || ticket.user_id.slice(0, 8)}
                    {' آ· '}
                    {formatDateTime(ticket.updated_at, locale)}
                  </p>
                </div>
                <StatusBadge kind="ticket" status={ticket.status} label={ts(`ticket.${ticket.status}`)} />
              </div>

              <div className="mt-4 flex flex-wrap gap-2 border-t border-white/[0.06] pt-4">
                <ActionButton
                  endpoint={`/api/admin/tickets/${ticket.id}/status`}
                  body={{ status: 'answered' }}
                  label={ts('ticket.answered')}
                  tone="success"
                  disabled={ticket.status === 'closed' || ticket.status === 'answered'}
                />
                <ActionButton
                  endpoint={`/api/admin/tickets/${ticket.id}/status`}
                  body={{ status: 'pending' }}
                  label={ts('ticket.pending')}
                  tone="warning"
                  disabled={ticket.status === 'closed'}
                />
                <ActionButton
                  endpoint={`/api/admin/tickets/${ticket.id}/status`}
                  body={{ status: 'open' }}
                  label={t('support.open')}
                  tone="neutral"
                  disabled={ticket.status === 'open'}
                />
                <ActionButton
                  endpoint={`/api/admin/tickets/${ticket.id}/status`}
                  body={{ status: 'closed' }}
                  label={t('support.close')}
                  tone="danger"
                  disabled={ticket.status === 'closed'}
                />
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
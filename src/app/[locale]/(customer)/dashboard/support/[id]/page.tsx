import { notFound } from 'next/navigation';
import { setRequestLocale } from 'next-intl/server';
import { getTranslations } from 'next-intl/server';
import { ArrowRight, ArrowLeft } from 'lucide-react';
import { requireUser } from '@/lib/auth/session';
import { getMyTickets, getTicketMessages } from '@/lib/data/dashboard';
import { StatusBadge } from '@/components/shared/status-badge';
import { TicketReplyForm } from '@/components/dashboard/ticket-forms';
import { Link } from '@/i18n/navigation';
import { formatDateTime } from '@/lib/utils/format';
import { routing } from '@/i18n/routing';
import { cn } from '@/lib/utils/cn';

export const dynamic = 'force-dynamic';

export default async function TicketDetailPage({
  params,
}: {
  params: { locale: string; id: string };
}) {
  const locale = routing.locales.includes(params.locale as 'ar' | 'en')
    ? (params.locale as 'ar' | 'en')
    : routing.defaultLocale;
  setRequestLocale(locale);
  await requireUser(locale);
  const t = await getTranslations('dashboard');
  const tc = await getTranslations('common');
  const Arrow = locale === 'ar' ? ArrowRight : ArrowLeft;

  const tickets = await getMyTickets();
  const ticket = tickets.find((tk) => tk.id === params.id);
  if (!ticket) notFound();

  const messages = await getTicketMessages(ticket.id);

  return (
    <div className="flex flex-col gap-6">
      <header>
        <Link
          href="/dashboard/support"
          className="mb-3 inline-flex items-center gap-1.5 text-small text-muted-foreground transition-colors hover:text-foreground"
        >
          <Arrow className="h-4 w-4" aria-hidden="true" />
          {t('support.title')}
        </Link>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-heading-2 text-foreground">{ticket.subject}</h1>
            <p dir="ltr" className="font-mono text-small text-muted-foreground">
              {t('support.ticketNumber')}: {ticket.ticket_number ?? 'â€”'}
            </p>
          </div>
          <StatusBadge
            kind="ticket"
            status={ticket.status}
            label={t(`support.statuses.${ticket.status}`)}
          />
        </div>
      </header>

      <div className="flex flex-col gap-3">
        {messages.map((message) => (
          <div
            key={message.id}
            className={cn(
              'max-w-[85%] rounded-2xl border p-4',
              message.is_admin
                ? 'self-start border-primary/25 bg-primary/[0.06]'
                : 'self-end border-white/[0.06] bg-card'
            )}
          >
            <p className="text-small font-semibold text-foreground">
              {message.is_admin ? tc('admin') : tc('client')}
              <span className="ms-2 font-normal text-muted-foreground">
                {formatDateTime(message.created_at, locale)}
              </span>
            </p>
            <p className="mt-2 whitespace-pre-wrap text-body text-foreground/85">{message.body}</p>
          </div>
        ))}
        {messages.length === 0 && (
          <p className="rounded-2xl border border-dashed border-border p-6 text-center text-small text-muted-foreground">
            {tc('notes')}
          </p>
        )}
      </div>

      {ticket.status !== 'closed' ? (
        <TicketReplyForm ticketId={ticket.id} />
      ) : (
        <p className="rounded-xl bg-muted/30 p-3 text-small text-muted-foreground">
          {t('support.statuses.closed')}
        </p>
      )}
    </div>
  );
}
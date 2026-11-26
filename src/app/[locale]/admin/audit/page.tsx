import { setRequestLocale, getTranslations } from 'next-intl/server';
import { ScrollText } from 'lucide-react';
import { requireAdmin } from '@/lib/auth/session';
import { getAdminAuditLogs } from '@/lib/data/admin';
import { formatDateTime } from '@/lib/utils/format';
import { routing } from '@/i18n/routing';

export const dynamic = 'force-dynamic';

export default async function AdminAuditPage({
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

  const logs = await getAdminAuditLogs();

  return (
    <div className="flex flex-col gap-6">
      <header>
        <h1 className="text-heading-1 text-foreground">{t('audit.title')}</h1>
        <p className="mt-1 text-small text-muted-foreground">{t('audit.subtitle')}</p>
      </header>

      {logs.length === 0 ? (
        <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-border px-6 py-14 text-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/10 text-primary">
            <ScrollText className="h-7 w-7" aria-hidden="true" />
          </div>
          <p className="text-sm text-muted-foreground">{t('audit.empty')}</p>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-white/[0.06] bg-card">
          <table className="w-full text-small">
            <thead>
              <tr className="border-b border-white/[0.06] text-label text-muted-foreground">
                <th className="px-4 py-3 text-start">{t('audit.time')}</th>
                <th className="px-4 py-3 text-start">{t('audit.action')}</th>
                <th className="px-4 py-3 text-start">{t('audit.entity')}</th>
                <th className="px-4 py-3 text-start">{t('audit.actor')}</th>
              </tr>
            </thead>
            <tbody>
              {logs.map((log) => (
                <tr key={log.id} className="border-b border-white/[0.03] last:border-0">
                  <td className="whitespace-nowrap px-4 py-3 text-muted-foreground">
                    {formatDateTime(log.created_at, locale)}
                  </td>
                  <td dir="ltr" className="px-4 py-3 font-mono text-foreground">{log.action}</td>
                  <td dir="ltr" className="px-4 py-3 text-muted-foreground">
                    {log.entity_type}
                    {log.entity_id ? ` آ· ${log.entity_id.slice(0, 8)}` : ''}
                  </td>
                  <td dir="ltr" className="px-4 py-3 text-muted-foreground">
                    {log.actor_email || log.actor_id?.slice(0, 8) || 'â€”'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
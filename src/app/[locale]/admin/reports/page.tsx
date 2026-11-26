import { setRequestLocale, getTranslations } from 'next-intl/server';
import { FileText } from 'lucide-react';
import { requireAdmin } from '@/lib/auth/session';
import { getAdminAccounts, getAdminReports } from '@/lib/data/admin';
import { ReportUploadForm } from '@/components/admin/report-upload-form';
import { formatDate, formatNumber } from '@/lib/utils/format';
import { routing } from '@/i18n/routing';

export const dynamic = 'force-dynamic';

export default async function AdminReportsPage({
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

  const [accounts, reports] = await Promise.all([getAdminAccounts(), getAdminReports()]);
  const accountOptions = accounts.map((a) => ({
    id: a.id,
    label: `${a.broker_name} (${a.account_ref.slice(-4)})`,
  }));
  const accountLabel = (id: string): string => {
    const acc = accounts.find((a) => a.id === id);
    return acc ? `${acc.broker_name} (${acc.account_ref.slice(-4)})` : 'â€”';
  };

  return (
    <div className="flex flex-col gap-6">
      <header>
        <h1 className="text-heading-1 text-foreground">{t('reports.title')}</h1>
      </header>

      {reports.length === 0 ? (
        <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-border px-6 py-14 text-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/10 text-primary">
            <FileText className="h-7 w-7" aria-hidden="true" />
          </div>
          <p className="text-sm text-muted-foreground">{t('reports.empty')}</p>
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          {reports.map((report) => {
            const metrics = report.metrics as { realized_pnl?: number } | null;
            return (
              <article key={report.id} className="rounded-2xl border border-white/[0.06] bg-card p-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="text-body font-semibold text-foreground">
                      {locale === 'ar' ? report.title_ar || report.title_en : report.title_en || report.title_ar}
                    </p>
                    <p dir="ltr" className="text-small text-muted-foreground">
                      {accountLabel(report.trading_account_id)} آ· {report.period_type}
                    </p>
                  </div>
                  <p dir="ltr" className="text-small text-muted-foreground">
                    {formatDate(report.period_start, locale)} â†گ {formatDate(report.period_end, locale)}
                  </p>
                </div>
                {(report.summary_ar || report.summary_en) && (
                  <p className="mt-3 rounded-lg bg-muted/40 p-3 text-small text-muted-foreground">
                    {locale === 'ar' ? report.summary_ar || report.summary_en : report.summary_en || report.summary_ar}
                  </p>
                )}
                <dl className="mt-3 grid gap-3 text-small sm:grid-cols-2">
                  <div>
                    <dt className="text-label text-muted-foreground">{t('reports.realizedPnl')}</dt>
                    <dd
                      dir="ltr"
                      className={
                        metrics?.realized_pnl === undefined || metrics?.realized_pnl === null
                          ? 'text-foreground'
                          : metrics.realized_pnl >= 0
                            ? 'font-mono text-success'
                            : 'font-mono text-destructive'
                      }
                    >
                      {metrics?.realized_pnl === undefined || metrics?.realized_pnl === null
                        ? 'â€”'
                        : `$${formatNumber(metrics.realized_pnl, locale)}`}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-label text-muted-foreground">{t('audit.time')}</dt>
                    <dd className="text-foreground">{formatDate(report.created_at, locale)}</dd>
                  </div>
                </dl>
              </article>
            );
          })}
        </div>
      )}

      {accountOptions.length > 0 && <ReportUploadForm accounts={accountOptions} />}
    </div>
  );
}
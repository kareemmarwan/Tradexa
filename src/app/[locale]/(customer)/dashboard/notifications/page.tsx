import { setRequestLocale } from 'next-intl/server';
import { getTranslations } from 'next-intl/server';
import { Bell } from 'lucide-react';
import { requireUser } from '@/lib/auth/session';
import { getMyNotifications } from '@/lib/data/dashboard';
import { MarkAllReadButton } from '@/components/dashboard/notification-actions';
import { formatDateTime } from '@/lib/utils/format';
import { routing } from '@/i18n/routing';
import { cn } from '@/lib/utils/cn';

export const dynamic = 'force-dynamic';

export default async function DashboardNotificationsPage({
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

  const notifications = await getMyNotifications();
  const unreadIds = notifications.filter((n) => !n.is_read).map((n) => n.id);

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-heading-1 text-foreground">{t('notifications.title')}</h1>
          <p className="mt-1 text-small text-muted-foreground">{t('notifications.subtitle')}</p>
        </div>
        <MarkAllReadButton ids={unreadIds} />
      </header>

      {notifications.length === 0 ? (
        <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-border px-6 py-14 text-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/10 text-primary">
            <Bell className="h-7 w-7" aria-hidden="true" />
          </div>
          <p className="max-w-md text-sm text-muted-foreground">{t('notifications.empty')}</p>
        </div>
      ) : (
        <ul className="grid gap-2">
          {notifications.map((notification) => (
            <li
              key={notification.id}
              className={cn(
                'rounded-2xl border p-4',
                notification.is_read
                  ? 'border-white/[0.06] bg-card'
                  : 'border-primary/25 bg-primary/[0.05]'
              )}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-body font-semibold text-foreground">
                  {!notification.is_read && (
                    <span className="me-2 inline-block h-2 w-2 rounded-full bg-primary align-middle" aria-hidden="true" />
                  )}
                  {locale === 'ar' ? notification.title_ar : notification.title_en ?? notification.title_ar}
                  {!notification.is_read && (
                    <span className="ms-2 text-label text-primary">{t('notifications.unread')}</span>
                  )}
                </p>
                <span className="text-small text-muted-foreground">
                  {formatDateTime(notification.created_at, locale)}
                </span>
              </div>
              {(locale === 'ar' ? notification.body_ar : notification.body_en ?? notification.body_ar) && (
                <p className="mt-1.5 text-small text-foreground/80">
                  {locale === 'ar' ? notification.body_ar : notification.body_en ?? notification.body_ar}
                </p>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
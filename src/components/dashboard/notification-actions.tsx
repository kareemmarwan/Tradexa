'use client';

import * as React from 'react';
import { useTranslations } from 'next-intl';
import { useRouter } from '@/i18n/navigation';
import { toast } from 'sonner';
import { CheckCheck } from 'lucide-react';

export function MarkAllReadButton({ ids }: { ids: string[] }) {
  const t = useTranslations('dashboard');
  const tc = useTranslations('common');
  const router = useRouter();
  const [busy, setBusy] = React.useState(false);

  async function markAll() {
    setBusy(true);
    const results = await Promise.all(
      ids.map((id) =>
        fetch('/api/notifications/read', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ id }),
        })
      )
    );
    setBusy(false);
    if (results.every((r) => r.ok)) {
      toast.success(t('notifications.markAllRead'));
      router.refresh();
    } else {
      toast.error(tc('errors.generic'));
    }
  }

  return (
    <button
      type="button"
      onClick={markAll}
      disabled={busy || ids.length === 0}
      className="tap-target inline-flex h-9 items-center gap-1.5 rounded-lg border border-border bg-card px-3 text-small font-medium text-foreground transition-colors hover:border-primary/40 disabled:opacity-40"
    >
      <CheckCheck className="h-4 w-4" aria-hidden="true" />
      {t('notifications.markAllRead')}
    </button>
  );
}

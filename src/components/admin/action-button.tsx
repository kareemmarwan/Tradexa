'use client';

import * as React from 'react';
import { useTranslations } from 'next-intl';
import { useRouter } from '@/i18n/navigation';
import { toast } from 'sonner';
import { Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils/cn';

const TONES = {
  primary: 'border-primary/30 bg-primary/10 text-primary hover:bg-primary/20',
  success: 'border-success/30 bg-success/10 text-success hover:bg-success/20',
  warning: 'border-warning/40 bg-warning/10 text-warning-foreground hover:bg-warning/20',
  danger: 'border-destructive/30 bg-destructive/10 text-destructive hover:bg-destructive/20',
  neutral: 'border-border bg-card text-foreground hover:border-primary/40',
} as const;

export interface ActionButtonProps {
  endpoint: string;
  body: Record<string, unknown>;
  label: string;
  tone?: keyof typeof TONES;
  disabled?: boolean;
  confirmText?: string;
  className?: string;
  method?: string;
}

/** Posts a JSON body to an admin endpoint and refreshes on success. */
export function ActionButton({
  endpoint,
  body,
  label,
  tone = 'neutral',
  disabled,
  confirmText,
  className,
  method = 'POST',
}: ActionButtonProps) {
  const tc = useTranslations('common');
  const router = useRouter();
  const [busy, setBusy] = React.useState(false);

  async function run() {
    if (confirmText && !window.confirm(confirmText)) return;
    setBusy(true);
    const res = await fetch(endpoint, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    setBusy(false);
    if (res.ok) {
      toast.success(tc('confirm'));
      router.refresh();
    } else {
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      toast.error(data.error ?? tc('errors.generic'));
    }
  }

  return (
    <button
      type="button"
      onClick={run}
      disabled={disabled || busy}
      className={cn(
        'tap-target inline-flex h-8 items-center gap-1.5 rounded-lg border px-3 text-small font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-40',
        TONES[tone],
        className
      )}
    >
      {busy && <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />}
      {label}
    </button>
  );
}

/** Inline text-input prompt button (e.g. for reasons/references). */
export function PromptActionButton({
  endpoint,
  buildBody,
  label,
  promptLabel,
  tone = 'neutral',
  disabled,
  required = false,
}: {
  endpoint: string;
  buildBody: (value: string) => Record<string, unknown>;
  label: string;
  promptLabel: string;
  tone?: keyof typeof TONES;
  disabled?: boolean;
  required?: boolean;
}) {
  const tc = useTranslations('common');
  const router = useRouter();
  const [busy, setBusy] = React.useState(false);

  async function run() {
    const value = window.prompt(promptLabel) ?? '';
    if (required && !value.trim()) return;
    if (!required && !value.trim()) return; // cancel / empty = abort
    setBusy(true);
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(buildBody(value.trim())),
    });
    setBusy(false);
    if (res.ok) {
      toast.success(tc('confirm'));
      router.refresh();
    } else {
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      toast.error(data.error ?? tc('errors.generic'));
    }
  }

  return (
    <button
      type="button"
      onClick={run}
      disabled={disabled || busy}
      className={cn(
        'tap-target inline-flex h-8 items-center rounded-lg border px-3 text-small font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-40',
        TONES[tone]
      )}
    >
      {busy && <Loader2 className="me-1.5 h-3.5 w-3.5 animate-spin" aria-hidden="true" />}
      {label}
    </button>
  );
}

import type { LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils/cn';

export interface StatCardProps {
  icon?: LucideIcon;
  label: string;
  value: string;
  hint?: string;
  tone?: 'neutral' | 'positive' | 'negative' | 'primary';
  className?: string;
}

const toneClasses = {
  neutral: 'text-foreground',
  positive: 'text-success',
  negative: 'text-destructive',
  primary: 'text-primary',
} as const;

export function StatCard({ icon: Icon, label, value, hint, tone = 'neutral', className }: StatCardProps) {
  return (
    <div className={cn('metric-card', className)}>
      <div className="flex items-center gap-2 text-label text-muted-foreground">
        {Icon && <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />}
        <span className="truncate">{label}</span>
      </div>
      <p dir="ltr" className={cn('mt-2 font-mono text-xl font-bold tabular-nums', toneClasses[tone])}>
        {value}
      </p>
      {hint && <p className="mt-1 text-small text-muted-foreground">{hint}</p>}
    </div>
  );
}

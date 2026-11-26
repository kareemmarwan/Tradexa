import { Badge } from '@/components/ui/badge';
import type { LucideIcon } from 'lucide-react';

type Variant = 'default' | 'primary' | 'success' | 'warning' | 'danger' | 'muted' | 'outline';

const STATUS_VARIANTS: Record<string, Variant> = {
  // subscription requests
  pending: 'warning',
  needs_info: 'warning',
  approved: 'success',
  rejected: 'danger',
  cancelled: 'muted',
  // subscriptions
  active: 'success',
  paused: 'warning',
  ended: 'muted',
  // withdrawals
  processing: 'warning',
  completed: 'success',
  // accounts
  managed: 'success',
  pending_setup: 'warning',
  closed: 'muted',
  // reviews
  hidden: 'muted',
  // tickets
  open: 'warning',
  answered: 'success',
};

export function StatusBadge({
  status,
  label,
  icon: Icon,
}: {
  kind: 'subscriptionRequest' | 'subscription' | 'withdrawal' | 'account' | 'review' | 'ticket';
  status: string;
  label?: string;
  icon?: LucideIcon;
}) {
  const variant = STATUS_VARIANTS[status] ?? 'muted';
  return (
    <Badge variant={variant}>
      {Icon && <Icon className="h-3 w-3" aria-hidden="true" />}
      {label ?? status}
    </Badge>
  );
}

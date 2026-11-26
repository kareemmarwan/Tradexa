'use client';

import { useTranslations } from 'next-intl';
import {
  LayoutDashboard,
  Inbox,
  BadgeCheck,
  Layers,
  Users,
  Briefcase,
  Activity,
  Wallet,
  HandCoins,
  FileText,
  Star,
  Headphones,
  Settings,
  ScrollText,
  type LucideIcon,
} from 'lucide-react';
import { Link, usePathname } from '@/i18n/navigation';
import { cn } from '@/lib/utils/cn';

interface NavItem {
  href: string;
  label: string;
  icon: LucideIcon;
  exact?: boolean;
}

export interface NavGroup {
  label?: string;
  items: NavItem[];
}

/** Shared admin navigation data — consumed by the desktop sidebar and the mobile drawer. */
export function useAdminNavGroups(): NavGroup[] {
  const t = useTranslations('admin');

  return [
    {
      items: [{ href: '/admin', label: t('nav.overview'), icon: LayoutDashboard, exact: true }],
    },
    {
      label: t('nav.requests'),
      items: [
        { href: '/admin/requests', label: t('nav.requests'), icon: Inbox },
        { href: '/admin/subscriptions', label: t('nav.subscriptions'), icon: BadgeCheck },
        { href: '/admin/plans', label: t('nav.plans'), icon: Layers },
      ],
    },
    {
      label: t('nav.clients'),
      items: [
        { href: '/admin/clients', label: t('nav.clients'), icon: Users },
        { href: '/admin/accounts', label: t('nav.accounts'), icon: Briefcase },
        { href: '/admin/performance', label: t('nav.performance'), icon: Activity },
        { href: '/admin/reports', label: t('nav.reports'), icon: FileText },
      ],
    },
    {
      label: t('nav.finance'),
      items: [
        { href: '/admin/finance', label: t('nav.finance'), icon: Wallet },
        { href: '/admin/withdrawals', label: t('nav.withdrawals'), icon: HandCoins },
      ],
    },
    {
      label: t('nav.reviews'),
      items: [
        { href: '/admin/reviews', label: t('nav.reviews'), icon: Star },
        { href: '/admin/support', label: t('nav.support'), icon: Headphones },
        { href: '/admin/settings', label: t('nav.settings'), icon: Settings },
        { href: '/admin/audit', label: t('nav.audit'), icon: ScrollText },
      ],
    },
  ];
}

export function AdminSidebarNav() {
  const t = useTranslations('admin');
  const pathname = usePathname();
  const groups = useAdminNavGroups();

  return (
    <nav aria-label={t('nav.overview')} className="flex flex-col gap-5">
      {groups.map((group, gi) => (
        <div key={gi} className="flex flex-col gap-1">
          {group.label && (
            <p className="px-2.5 pb-0.5 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground/60">
              {group.label}
            </p>
          )}
          {group.items.map((item) => {
            const active = item.exact ? pathname === item.href : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href as '/admin'}
                aria-current={active ? 'page' : undefined}
                className={cn(
                  'flex items-center gap-1.5 truncate rounded-lg border px-2 py-1.5 text-[13px] font-medium transition-all duration-200',
                  active
                    ? 'border-primary/30 bg-primary/10 text-primary shadow-glow-sm'
                    : 'border-transparent text-muted-foreground hover:border-border hover:bg-card hover:text-foreground'
                )}
              >
                <item.icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span className="truncate">{item.label}</span>
              </Link>
            );
          })}
        </div>
      ))}
    </nav>
  );
}

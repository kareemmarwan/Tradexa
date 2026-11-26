'use client';

import * as React from 'react';
import { useTranslations } from 'next-intl';
import {
  LayoutDashboard,
  Briefcase,
  Activity,
  Wallet,
  HandCoins,
  BadgeCheck,
  Star,
  Headphones,
  Bell,
  Settings,
  Menu,
  X,
  LogOut,
  ChevronRight,
  Globe,
  type LucideIcon,
} from 'lucide-react';
import { toast } from 'sonner';
import { Link, usePathname, useRouter } from '@/i18n/navigation';
import { Logo } from '@/components/brand/logo';
import { LanguageSwitcher } from '@/components/layout/language-switcher';
import { ThemeToggle } from '@/components/layout/theme';
import { createClient } from '@/lib/supabase/client';
import { cn } from '@/lib/utils/cn';

interface NavItem {
  href: string;
  label: string;
  icon: LucideIcon;
  exact?: boolean;
}

function useDashboardNav(): NavItem[] {
  const t = useTranslations('dashboard');
  return [
    { href: '/dashboard', label: t('nav.overview'), icon: LayoutDashboard, exact: true },
    { href: '/dashboard/accounts', label: t('nav.accounts'), icon: Briefcase },
    { href: '/dashboard/performance', label: t('nav.performance'), icon: Activity },
    { href: '/dashboard/finance', label: t('nav.finance'), icon: Wallet },
    { href: '/dashboard/withdrawals', label: t('nav.withdrawals'), icon: HandCoins },
    { href: '/dashboard/subscription', label: t('nav.subscription'), icon: BadgeCheck },
    { href: '/dashboard/reviews', label: t('nav.reviews'), icon: Star },
    { href: '/dashboard/support', label: t('nav.support'), icon: Headphones },
    { href: '/dashboard/notifications', label: t('nav.notifications'), icon: Bell },
    { href: '/dashboard/settings', label: t('nav.settings'), icon: Settings },
  ];
}

function useLogout() {
  const t = useTranslations('nav');
  const router = useRouter();
  return async function handleLogout() {
    const supabase = createClient();
    await supabase.auth.signOut();
    toast.success(t('logout'));
    router.push('/');
    router.refresh();
  };
}

/** Desktop sidebar (hidden below lg — the mobile drawer takes over). */
export function DashboardSidebar() {
  const t = useTranslations('dashboard');
  const pathname = usePathname();
  const items = useDashboardNav();

  return (
    <nav aria-label={t('nav.overview')} className="flex flex-col gap-1">
      {items.map((item) => {
        const active = item.exact ? pathname === item.href : pathname.startsWith(item.href);
        return (
          <Link
            key={item.href}
            href={item.href as '/dashboard'}
            aria-current={active ? 'page' : undefined}
            className={cn(
              'flex items-center gap-2 truncate rounded-lg border px-2.5 py-2 text-[13px] font-medium transition-all duration-200',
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
    </nav>
  );
}

/** Mobile top bar + off-canvas drawer (mirrors the admin mobile nav). */
export function DashboardMobileNav({
  email,
  fullName,
}: {
  email: string | null;
  fullName: string | null;
}) {
  const t = useTranslations('dashboard');
  const tNav = useTranslations('nav');
  const tc = useTranslations('common');
  const pathname = usePathname();
  const items = useDashboardNav();
  const handleLogout = useLogout();
  const [open, setOpen] = React.useState(false);

  React.useEffect(() => {
    setOpen(false);
  }, [pathname]);

  React.useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.key === 'Escape') setOpen(false);
    }
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, []);

  React.useEffect(() => {
    if (open) {
      const prev = document.body.style.overflow;
      document.body.style.overflow = 'hidden';
      return () => {
        document.body.style.overflow = prev;
      };
    }
  }, [open]);

  let itemIndex = 0;

  return (
    <>
      <div className="glass-header sticky top-0 z-30 shadow-lg shadow-black/20 lg:hidden">
        <div className="flex h-16 items-center gap-3 px-4">
          <button
            type="button"
            onClick={() => setOpen(true)}
            aria-label={tNav('openMenu')}
            aria-expanded={open}
            className="tap-target inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-white/[0.12] bg-white/[0.04] transition-all duration-200 hover:border-white/25 hover:bg-white/[0.09]"
          >
            <Menu className="icon-solid h-5 w-5" />
          </button>
          <Link href="/dashboard" className="group flex min-w-0 items-center gap-2">
            <Logo tone="onDark" size="sm" markOnly />
            <span
              dir="ltr"
              className="truncate font-brand text-[14px] font-bold leading-none tracking-[1px] text-white"
            >
              TRADEXA
            </span>
          </Link>
          <span className="mx-1 h-5 w-px shrink-0 bg-white/[0.08]" aria-hidden="true" />
          <span className="truncate text-[13px] font-semibold text-white/60">
            {t('nav.overview')}
          </span>
        </div>
      </div>

      <div
        className={cn(
          'fixed inset-0 z-40 bg-black/60 backdrop-blur-sm transition-opacity duration-300 lg:hidden',
          open ? 'opacity-100' : 'pointer-events-none opacity-0'
        )}
        onClick={() => setOpen(false)}
        aria-hidden="true"
      />

      <aside
        role="dialog"
        aria-modal="true"
        aria-label={t('nav.overview')}
        className={cn(
          'fixed inset-y-0 start-0 z-50 flex w-[300px] max-w-[86vw] flex-col overflow-y-auto border-e border-white/[0.08] bg-navy/95 shadow-2xl backdrop-blur-xl transition-transform duration-300 ease-out lg:hidden',
          open ? 'translate-x-0' : 'ltr:-translate-x-full rtl:translate-x-full'
        )}
      >
        <div
          className="pointer-events-none absolute inset-y-0 end-0 w-px bg-gradient-to-b from-transparent via-[#C9A24B]/70 to-transparent"
          aria-hidden="true"
        />

        <div className="flex h-16 shrink-0 items-center justify-between gap-3 border-b border-white/[0.06] px-4">
          <Link href="/dashboard" className="flex items-center gap-2">
            <Logo tone="onDark" size="sm" markOnly />
            <span
              dir="ltr"
              className="font-brand text-[14px] font-bold leading-none tracking-[1px] text-white"
            >
              TRADEXA
            </span>
          </Link>
          <button
            type="button"
            onClick={() => setOpen(false)}
            aria-label={tNav('closeMenu')}
            className="tap-target inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-white/[0.12] bg-white/[0.04] text-white/60 transition-all duration-200 hover:border-white/25 hover:bg-white/[0.09] hover:text-white"
          >
            <X className="icon-solid h-5 w-5" />
          </button>
        </div>

        <div className="flex flex-1 flex-col gap-1.5 px-3 pb-6 pt-4">
          <div
            className={cn(
              'flex items-center gap-3 rounded-2xl border border-white/[0.08] bg-white/[0.04] p-3',
              open && 'animate-fade-up opacity-0'
            )}
            style={open ? { animationDelay: '40ms' } : undefined}
          >
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#C9A24B] to-[#E9C97D] shadow-glow-sm">
              <span className="text-sm font-bold text-navy">
                {(fullName ?? email ?? 'U').charAt(0).toUpperCase()}
              </span>
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-[13px] font-semibold text-white">{fullName ?? email}</p>
              <p className="mt-0.5 text-[11px] text-white/40">{tc('dashboard')}</p>
            </div>
            <button
              type="button"
              onClick={handleLogout}
              aria-label={tNav('logout')}
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-red-500/20 bg-red-500/[0.08] text-red-400 transition-colors hover:bg-red-500/15"
            >
              <LogOut className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          {items.map((item) => {
            const active = item.exact ? pathname === item.href : pathname.startsWith(item.href);
            const delay = `${90 + itemIndex * 45}ms`;
            itemIndex += 1;
            return (
              <Link
                key={item.href}
                href={item.href as '/dashboard'}
                onClick={() => setOpen(false)}
                aria-current={active ? 'page' : undefined}
                className={cn(
                  'relative flex min-h-[48px] items-center gap-3.5 overflow-hidden rounded-xl px-3.5 text-[15px] font-medium transition-colors duration-200',
                  active
                    ? 'bg-gradient-to-r from-[#C9A24B]/25 via-[#E9C97D]/10 to-transparent text-white'
                    : 'text-white/60 hover:bg-white/[0.05] hover:text-white',
                  open && 'animate-fade-up opacity-0'
                )}
                style={open ? { animationDelay: delay } : undefined}
              >
                {active && (
                  <span
                    className="absolute inset-y-2 start-0 w-[3px] rounded-full bg-gradient-to-b from-[#C9A24B] to-[#E9C97D]"
                    aria-hidden="true"
                  />
                )}
                <span
                  className={cn(
                    'flex h-9 w-9 shrink-0 items-center justify-center rounded-lg transition-colors',
                    active ? 'bg-white/[0.14] text-white' : 'bg-white/[0.05] text-white/50'
                  )}
                >
                  <item.icon className="h-[18px] w-[18px]" aria-hidden="true" />
                </span>
                <span className="flex-1">{item.label}</span>
                <ChevronRight
                  className={cn(
                    'h-4 w-4 shrink-0 transition-transform duration-200 rtl:rotate-180',
                    active ? 'text-white/50' : 'text-white/25'
                  )}
                  aria-hidden="true"
                />
              </Link>
            );
          })}

          <div
            className={cn(
              'mt-2.5 flex items-center justify-between gap-3 rounded-2xl border border-white/[0.06] bg-white/[0.03] px-4 py-2.5',
              open && 'animate-fade-up opacity-0'
            )}
            style={open ? { animationDelay: `${110 + itemIndex * 45}ms` } : undefined}
          >
            <LanguageSwitcher tone="onDark" />
            <div className="h-5 w-px bg-white/[0.08]" aria-hidden="true" />
            <ThemeToggle tone="onDark" />
          </div>

          <Link
            href="/"
            onClick={() => setOpen(false)}
            className={cn(
              'mt-2.5 inline-flex h-12 w-full items-center justify-center gap-2 rounded-2xl border border-white/[0.1] bg-white/[0.04] text-[14px] font-semibold text-white/70 transition-colors hover:border-white/25 hover:text-white',
              open && 'animate-fade-up opacity-0'
            )}
            style={open ? { animationDelay: `${130 + itemIndex * 45}ms` } : undefined}
          >
            <Globe className="h-4 w-4" aria-hidden="true" />
            {tNav('dashboard')}
          </Link>
        </div>
      </aside>
    </>
  );
}

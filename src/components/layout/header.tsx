'use client';

import * as React from 'react';
import { useTranslations, useLocale } from 'next-intl';
import { Link, useRouter, usePathname } from '@/i18n/navigation';
import {
  Menu,
  X,
  LogOut,
  LayoutDashboard,
  Settings,
  Briefcase,
  Home,
  TrendingUp,
  Layers,
  HelpCircle,
  ChevronRight,
  ArrowLeft,
  ArrowRight,
} from 'lucide-react';
import { toast } from 'sonner';
import { LanguageSwitcher } from '@/components/layout/language-switcher';
import { ThemeToggle } from '@/components/layout/theme';
import { Logo } from '@/components/brand/logo';
import { createClient } from '@/lib/supabase/client';
import { cn } from '@/lib/utils/cn';

export interface HeaderUser {
  id: string;
  email: string | null;
  fullName: string | null;
  role: 'customer' | 'admin';
}

export function Header({ user }: { user: HeaderUser | null }) {
  const t = useTranslations('nav');
  const tc = useTranslations('common');
  const locale = useLocale();
  const Arrow = locale === 'ar' ? ArrowLeft : ArrowRight;
  const router = useRouter();
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = React.useState(false);
  const [menuOpen, setMenuOpen] = React.useState(false);
  const [scrolled, setScrolled] = React.useState(false);
  const menuRef = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    function onScroll() {
      setScrolled(window.scrollY > 20);
    }
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  React.useEffect(() => {
    function onClickOutside(event: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setMenuOpen(false);
      }
    }
    document.addEventListener('mousedown', onClickOutside);
    return () => document.removeEventListener('mousedown', onClickOutside);
  }, []);

  React.useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setMobileOpen(false);
        setMenuOpen(false);
      }
    }
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, []);

  async function handleLogout() {
    const supabase = createClient();
    await supabase.auth.signOut();
    toast.success(t('logout'));
    setMenuOpen(false);
    router.push('/');
    router.refresh();
  }

  const navLinks = [
    { href: '/', label: tc('home') },
    { href: '/#how', label: t('howItWorks') },
    { href: '/#plans', label: t('plans') },
    { href: '/#faq', label: t('faq') },
    { href: '/dashboard', label: tc('dashboard'), auth: true },
    { href: '/admin', label: t('admin'), admin: true },
  ];

  const isHome = pathname === '/';
  const transparent = isHome && !scrolled;
  /* Inside the admin dashboard the dedicated admin top bar + drawer take
     over below lg — the public header would stack a second hamburger there. */
  const isAdminRoute = pathname.startsWith('/admin');

  const mobileLinkIcons: Record<string, typeof Home> = {
    '/': Home,
    '/#how': TrendingUp,
    '/#plans': Layers,
    '/#faq': HelpCircle,
    '/dashboard': Briefcase,
    '/admin': LayoutDashboard,
  };

  return (
    <header
      className={cn(
        'sticky top-0 z-40 transition-all duration-300',
        transparent ? 'bg-transparent' : 'glass-header shadow-lg shadow-black/20',
        isAdminRoute && 'max-lg:hidden'
      )}
    >
      {/* Mobile Backdrop */}
      <div
        className={cn(
          'fixed inset-0 z-10 bg-black/60 backdrop-blur-sm transition-opacity duration-300 sm:hidden',
          mobileOpen ? 'opacity-100' : 'pointer-events-none opacity-0'
        )}
        onClick={() => setMobileOpen(false)}
        aria-hidden="true"
      />

      <div className="relative z-30 mx-auto flex h-16 max-w-[1180px] items-center justify-between gap-6 px-6 sm:px-12">
        {/* Logo */}
        <Link href="/" className="group flex shrink-0 items-center gap-2">
          <Logo tone="onDark" size="sm" markOnly />
          <span
            dir="ltr"
            className="hidden font-brand text-[15px] font-bold tracking-[1px] leading-none text-white sm:inline"
          >
            TRADEXA
          </span>
        </Link>

        {/* Desktop Nav */}
        <nav aria-label={t('menu')} className="hidden items-center gap-5 sm:flex sm:ms-14">
          {navLinks
            .filter((l) => !l.auth || user)
            .filter((l) => !l.admin || user?.role === 'admin')
            .map((l) => {
              const active = l.href.startsWith('/')
                ? l.href === '/'
                  ? pathname === '/'
                  : pathname.startsWith(l.href)
                : false;
              return (
                <Link
                  key={l.href}
                  href={l.href as '/'}
                  aria-current={active ? 'page' : undefined}
                  className={cn(
                    'relative whitespace-nowrap text-xs font-medium transition-all duration-200',
                    active ? 'text-white' : 'text-white/60 hover:text-white'
                  )}
                >
                  {l.label}
                </Link>
              );
            })}
        </nav>

        {/* Right Controls */}
        <div className="flex items-center gap-2 sm:ms-auto">
          <div className="hidden items-center gap-2 md:flex">
            <LanguageSwitcher tone="onDark" />
            <ThemeToggle tone="onDark" />
            <div className="mx-1 h-5 w-px bg-white/[0.08]" />

            {user && (
              <div className="relative" ref={menuRef}>
                <button
                  type="button"
                  onClick={() => setMenuOpen((v) => !v)}
                  aria-expanded={menuOpen}
                  aria-haspopup="menu"
                  className={cn(
                    'inline-flex h-9 items-center gap-1.5 rounded-lg px-2 text-[13px] font-medium transition-all duration-200',
                    menuOpen
                      ? 'bg-white/[0.12] text-white'
                      : 'text-white/60 hover:bg-white/[0.08] hover:text-white'
                  )}
                >
                  <div className="flex h-6 w-6 items-center justify-center rounded-md bg-gradient-to-br from-[#C9A24B] to-[#E9C97D]">
                    <span className="text-[11px] font-bold text-navy">
                      {(user.fullName ?? user.email ?? 'U').charAt(0).toUpperCase()}
                    </span>
                  </div>
                </button>
                {menuOpen && (
                  <div
                    role="menu"
                    className="absolute end-0 mt-2 w-52 animate-fade-in-scale overflow-hidden rounded-xl border border-white/[0.08] bg-navy/95 shadow-elevated-lg backdrop-blur-xl"
                  >
                    <div className="border-b border-white/[0.06] px-3.5 py-2.5">
                      <p className="truncate text-[13px] font-medium text-white">
                        {user.fullName ?? user.email}
                      </p>
                      <p className="mt-0.5 text-[11px] text-white/40">
                        {user.role === 'admin' ? tc('admin') : tc('dashboard')}
                      </p>
                    </div>
                    <div className="py-1">
                      <Link
                        href="/dashboard"
                        role="menuitem"
                        onClick={() => setMenuOpen(false)}
                        className="flex items-center gap-2.5 px-3.5 py-2 text-[13px] text-white/60 transition-colors hover:bg-white/[0.06] hover:text-white"
                      >
                        <Briefcase className="h-3.5 w-3.5" aria-hidden="true" />
                        {t('dashboard')}
                      </Link>
                      <Link
                        href="/dashboard/settings"
                        role="menuitem"
                        onClick={() => setMenuOpen(false)}
                        className="flex items-center gap-2.5 px-3.5 py-2 text-[13px] text-white/60 transition-colors hover:bg-white/[0.06] hover:text-white"
                      >
                        <Settings className="h-3.5 w-3.5" aria-hidden="true" />
                        {t('account')}
                      </Link>
                      {user.role === 'admin' && (
                        <Link
                          href="/admin"
                          role="menuitem"
                          onClick={() => setMenuOpen(false)}
                          className="flex items-center gap-2.5 px-3.5 py-2 text-[13px] text-white/60 transition-colors hover:bg-white/[0.06] hover:text-white"
                        >
                          <LayoutDashboard className="h-3.5 w-3.5" aria-hidden="true" />
                          {t('admin')}
                        </Link>
                      )}
                    </div>
                    <div className="border-t border-white/[0.06] py-1">
                      <button
                        type="button"
                        role="menuitem"
                        onClick={handleLogout}
                        className="flex w-full items-center gap-2.5 px-3.5 py-2 text-[13px] text-red-400 transition-colors hover:bg-red-500/10"
                      >
                        <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                        {t('logout')}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* CTA */}
          {user ? (
            <Link
              href="/dashboard"
              className="hidden h-[26px] shrink-0 items-center rounded-full bg-gradient-to-r from-[#C9A24B] to-[#E9C97D] px-4 text-[11px] font-bold text-navy shadow-glow-sm transition-all hover:brightness-110 sm:inline-flex"
            >
              {t('dashboard')}
            </Link>
          ) : (
            <Link
              href="/register"
              className="hidden h-[26px] shrink-0 items-center rounded-full bg-gradient-to-r from-[#C9A24B] to-[#E9C97D] px-4 text-[11px] font-bold text-navy shadow-glow-sm transition-all hover:brightness-110 sm:inline-flex"
            >
              {t('register')}
            </Link>
          )}

          {/* Mobile Hamburger */}
          <button
            type="button"
            className={cn(
              'tap-target inline-flex h-10 w-10 items-center justify-center rounded-xl border transition-all duration-200 sm:hidden',
              mobileOpen
                ? 'border-white/20 bg-white/[0.12] shadow-glow-sm'
                : 'border-white/[0.12] bg-white/[0.04] hover:border-white/25 hover:bg-white/[0.09]'
            )}
            onClick={() => setMobileOpen((v) => !v)}
            aria-label={mobileOpen ? t('closeMenu') : t('openMenu')}
            aria-expanded={mobileOpen}
          >
            {mobileOpen ? <X className="icon-solid h-5 w-5" /> : <Menu className="icon-solid h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Menu */}
      <div
        className={cn(
          'relative z-20 overflow-hidden transition-all duration-300 ease-out sm:hidden',
          mobileOpen ? 'max-h-[calc(100svh-4rem)] opacity-100' : 'max-h-0 opacity-0'
        )}
      >
        <div className="relative border-b border-white/[0.08] bg-navy/95 shadow-2xl backdrop-blur-xl">
          <div
            className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[#C9A24B]/70 to-transparent"
            aria-hidden="true"
          />

          <nav
            aria-label={t('menu')}
            className="mx-auto flex max-w-[1200px] flex-col gap-1.5 overflow-y-auto px-4 pb-6 pt-4"
          >
            <p className="px-1 pb-1 text-[11px] font-semibold uppercase tracking-[0.18em] text-white/35">
              {t('menu')}
            </p>

            {user && (
              <div
                className={cn(
                  'flex items-center gap-3 rounded-2xl border border-white/[0.08] bg-white/[0.04] p-3',
                  mobileOpen && 'animate-fade-up opacity-0'
                )}
                style={mobileOpen ? { animationDelay: '40ms' } : undefined}
              >
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#C9A24B] to-[#E9C97D] shadow-glow-sm">
                  <span className="text-sm font-bold text-navy">
                    {(user.fullName ?? user.email ?? 'U').charAt(0).toUpperCase()}
                  </span>
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[13px] font-semibold text-white">
                    {user.fullName ?? user.email}
                  </p>
                  <p className="text-[11px] text-white/40">
                    {user.role === 'admin' ? tc('admin') : t('dashboard')}
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-1.5">
                  <Link
                    href="/dashboard/settings"
                    onClick={() => setMobileOpen(false)}
                    aria-label={t('account')}
                    className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-white/[0.1] bg-white/[0.04] text-white/60 transition-colors hover:border-white/20 hover:text-white"
                  >
                    <Settings className="h-4 w-4" aria-hidden="true" />
                  </Link>
                  <button
                    type="button"
                    onClick={handleLogout}
                    aria-label={t('logout')}
                    className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-red-500/20 bg-red-500/[0.08] text-red-400 transition-colors hover:bg-red-500/15"
                  >
                    <LogOut className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </div>
            )}

            {navLinks
              .filter((l) => (!l.auth || user) && (!l.admin || user?.role === 'admin'))
              .map((l, i) => {
                const Icon = mobileLinkIcons[l.href] ?? Home;
                const active = l.href.startsWith('/')
                  ? l.href === '/'
                    ? pathname === '/'
                    : pathname.startsWith(l.href)
                  : false;
                const delay = `${80 + i * 45}ms`;
                return (
                  <Link
                    key={l.href}
                    href={l.href as '/'}
                    onClick={() => setMobileOpen(false)}
                    aria-current={active ? 'page' : undefined}
                    className={cn(
                      'relative flex min-h-[48px] items-center gap-3.5 overflow-hidden rounded-xl px-3.5 text-[15px] font-medium transition-colors duration-200',
                      active
                        ? 'bg-gradient-to-r from-[#C9A24B]/25 via-[#E9C97D]/10 to-transparent text-white'
                        : 'text-white/60 hover:bg-white/[0.05] hover:text-white',
                      mobileOpen && 'animate-fade-up opacity-0'
                    )}
                    style={mobileOpen ? { animationDelay: delay } : undefined}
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
                      <Icon className="h-[18px] w-[18px]" aria-hidden="true" />
                    </span>
                    <span className="flex-1">{l.label}</span>
                    <ChevronRight
                      className={`h-4 w-4 shrink-0 transition-transform duration-200 rtl:rotate-180 ${
                        active ? 'text-white/50' : 'text-white/25'
                      }`}
                      aria-hidden="true"
                    />
                  </Link>
                );
              })}

            <div
              className={cn(
                'mt-2.5 flex items-center justify-between gap-3 rounded-2xl border border-white/[0.06] bg-white/[0.03] px-4 py-2.5',
                mobileOpen && 'animate-fade-up opacity-0'
              )}
              style={mobileOpen ? { animationDelay: '420ms' } : undefined}
            >
              <LanguageSwitcher tone="onDark" />
              <div className="h-5 w-px bg-white/[0.08]" aria-hidden="true" />
              <ThemeToggle tone="onDark" />
            </div>

            <Link
              href={user ? '/dashboard' : '/register'}
              onClick={() => setMobileOpen(false)}
              className={cn(
                'mt-2.5 inline-flex h-12 w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-[#C9A24B] to-[#E9C97D] text-[15px] font-bold text-navy shadow-glow-sm transition-all hover:brightness-110 active:scale-[0.98]',
                mobileOpen && 'animate-fade-up opacity-0'
              )}
              style={mobileOpen ? { animationDelay: '460ms' } : undefined}
            >
              {user ? t('dashboard') : t('requestManagement')}
              <Arrow className="h-4 w-4" aria-hidden="true" />
            </Link>
          </nav>
        </div>
      </div>
    </header>
  );
}

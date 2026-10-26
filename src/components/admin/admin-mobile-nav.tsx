'use client';

import * as React from 'react';
import { useTranslations } from 'next-intl';
import { usePathname, useRouter, Link } from '@/i18n/navigation';
import { Menu, X, LogOut, ChevronRight, Globe } from 'lucide-react';
import Image from 'next/image';
import { toast } from 'sonner';
import logoImg from '@/app/logo.png';
import { useAdminNavGroups } from '@/components/admin/sidebar-nav';
import { LanguageSwitcher } from '@/components/layout/language-switcher';
import { ThemeToggle } from '@/components/layout/theme';
import { createClient } from '@/lib/supabase/client';
import { cn } from '@/lib/utils/cn';

export interface AdminMobileNavUser {
  email: string | null;
  fullName: string | null;
}

/**
 * Mobile navigation for the admin dashboard (lg:hidden):
 * a sticky top bar + an off-canvas drawer styled to match the site's
 * mobile menu (navy glass, glow accent, staggered fade-up).
 * The desktop sidebar in admin/layout.tsx takes over from lg up.
 */
export function AdminMobileNav({ email, fullName }: AdminMobileNavUser) {
  const t = useTranslations('admin');
  const tNav = useTranslations('nav');
  const router = useRouter();
  const pathname = usePathname();
  const groups = useAdminNavGroups();
  const [open, setOpen] = React.useState(false);

  /* Close automatically on navigation */
  React.useEffect(() => {
    setOpen(false);
  }, [pathname]);

  /* Escape closes + body scroll lock while open */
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

  async function handleLogout() {
    const supabase = createClient();
    await supabase.auth.signOut();
    toast.success(tNav('logout'));
    setOpen(false);
    router.push('/');
    router.refresh();
  }

  let itemIndex = 0;

  return (
    <>
      {/* ── Sticky top bar (mobile/tablet only) ── */}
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
          <Link href="/admin" className="group flex min-w-0 items-center gap-2">
            <Image
              src={logoImg}
              alt="NEXORA"
              priority
              className="h-6 w-auto shrink-0 object-contain transition-transform duration-300 group-hover:scale-105"
            />
            <span dir="ltr" className="truncate font-nexora text-[14px] font-extrabold leading-none tracking-[1.5px] text-white">
              NEXORA
            </span>
          </Link>
          <span className="mx-1 h-5 w-px shrink-0 bg-white/[0.08]" aria-hidden="true" />
          <span className="truncate text-[13px] font-semibold text-white/60">{t('title')}</span>
        </div>
      </div>

      {/* ── Backdrop ── */}
      <div
        className={cn(
          'fixed inset-0 z-40 bg-black/60 backdrop-blur-sm transition-opacity duration-300 lg:hidden',
          open ? 'opacity-100' : 'pointer-events-none opacity-0'
        )}
        onClick={() => setOpen(false)}
        aria-hidden="true"
      />

      {/* ── Off-canvas drawer (slides from the start edge, RTL-aware) ── */}
      <aside
        role="dialog"
        aria-modal="true"
        aria-label={t('title')}
        className={cn(
          'fixed inset-y-0 start-0 z-50 flex w-[300px] max-w-[86vw] flex-col overflow-y-auto border-e border-white/[0.08] bg-navy/95 shadow-2xl backdrop-blur-xl transition-transform duration-300 ease-out lg:hidden',
          open ? 'translate-x-0' : 'ltr:-translate-x-full rtl:translate-x-full'
        )}
      >
        {/* Glow accent along the opening edge */}
        <div
          className="pointer-events-none absolute inset-y-0 end-0 w-px bg-gradient-to-b from-transparent via-[#8456FC]/70 to-transparent"
          aria-hidden="true"
        />

        {/* Drawer header — brand + close */}
        <div className="flex h-16 shrink-0 items-center justify-between gap-3 border-b border-white/[0.06] px-4">
          <Link href="/admin" className="flex items-center gap-2">
            <Image src={logoImg} alt="NEXORA" className="h-6 w-auto object-contain" />
            <span dir="ltr" className="font-nexora text-[14px] font-extrabold leading-none tracking-[1.5px] text-white">
              NEXORA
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
          {/* Account card — mirrors the site's mobile menu */}
          <div
            className={cn(
              'flex items-center gap-3 rounded-2xl border border-white/[0.08] bg-white/[0.04] p-3',
              open && 'animate-fade-up opacity-0'
            )}
            style={open ? { animationDelay: '40ms' } : undefined}
          >
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#8456FC] to-[#30C0F0] shadow-glow-sm">
              <span className="text-sm font-bold text-white">
                {(fullName ?? email ?? 'A').charAt(0).toUpperCase()}
              </span>
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-[13px] font-semibold text-white">
                {fullName ?? email}
              </p>
              <p className="mt-0.5 text-[11px] text-white/40">{tNav('admin')}</p>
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

          {/* Grouped navigation — same items as the desktop sidebar */}
          {groups.map((group, gi) => (
            <div key={gi} className="flex flex-col gap-1">
              {group.label && (
                <p className="px-2.5 pb-0.5 pt-3 text-[11px] font-semibold uppercase tracking-[0.18em] text-white/35">
                  {group.label}
                </p>
              )}
              {group.items.map((item) => {
                const active = item.exact ? pathname === item.href : pathname.startsWith(item.href);
                const delay = `${90 + itemIndex * 45}ms`;
                itemIndex += 1;
                return (
                  <Link
                    key={item.href}
                    href={item.href as '/admin'}
                    onClick={() => setOpen(false)}
                    aria-current={active ? 'page' : undefined}
                    className={cn(
                      'relative flex min-h-[48px] items-center gap-3.5 overflow-hidden rounded-xl px-3.5 text-[15px] font-medium transition-colors duration-200',
                      active
                        ? 'bg-gradient-to-r from-[#8456FC]/25 via-[#30C0F0]/10 to-transparent text-white'
                        : 'text-white/60 hover:bg-white/[0.05] hover:text-white',
                      open && 'animate-fade-up opacity-0'
                    )}
                    style={open ? { animationDelay: delay } : undefined}
                  >
                    {active && (
                      <span
                        className="absolute inset-y-2 start-0 w-[3px] rounded-full bg-gradient-to-b from-[#8456FC] to-[#30C0F0]"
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
            </div>
          ))}

          {/* Utilities row — language & theme (same as the site menu) */}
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

          {/* Back to site */}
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
            {t('viewSite')}
          </Link>
        </div>
      </aside>
    </>
  );
}

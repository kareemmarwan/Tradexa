'use client';

import * as React from 'react';
import { LogoMark } from '@/components/brand/logo';

/* First-visit loading screen. Shows once per browser session
   (sessionStorage 'tradexa-splash') while the page loads, then fades out.
   A tiny inline script in <head> adds 'no-splash' before first paint on
   repeat visits so the overlay never flashes. */

const SESSION_KEY = 'tradexa-splash';
const MIN_MS = 1400; // keep it at least this long so it doesn't flicker
const MAX_MS = 7000; // hard cap even if window load never completes

export function SplashLoader() {
  const [hidden, setHidden] = React.useState(false);
  const [fading, setFading] = React.useState(false);
  const [progress, setProgress] = React.useState(0);

  React.useEffect(() => {
    try {
      if (sessionStorage.getItem(SESSION_KEY) === '1') {
        document.documentElement.classList.add('no-splash');
        setHidden(true);
        return;
      }
    } catch {
      /* storage unavailable — just show the splash */
    }

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const started = performance.now();
    let loaded = document.readyState === 'complete';
    let raf = 0;
    let timer = 0;
    let shown = -1;
    let p = reduced ? 100 : 0;

    const finalize = () => {
      setProgress(100);
      try {
        sessionStorage.setItem(SESSION_KEY, '1');
      } catch {
        /* ignore */
      }
      if (reduced) {
        document.documentElement.classList.add('no-splash');
        setHidden(true);
        return;
      }
      setFading(true);
      timer = window.setTimeout(() => {
        document.documentElement.classList.add('no-splash');
        setHidden(true);
      }, 560);
    };

    const tick = () => {
      const now = performance.now();
      const elapsed = now - started;
      const reached = loaded || elapsed > MAX_MS;
      const target = reached ? 100 : Math.min(92, elapsed / 30);
      p += (target - p) * 0.14;
      if (reached && p > 96) p = 100;
      const pct = Math.round(p);
      if (pct !== shown) {
        shown = pct;
        setProgress(pct);
      }
      if (reached && pct >= 100 && elapsed >= MIN_MS) {
        finalize();
        return;
      }
      raf = requestAnimationFrame(tick);
    };

    const onLoad = () => {
      loaded = true;
    };
    window.addEventListener('load', onLoad);
    raf = requestAnimationFrame(tick);

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    return () => {
      cancelAnimationFrame(raf);
      window.clearTimeout(timer);
      window.removeEventListener('load', onLoad);
      document.body.style.overflow = prevOverflow;
    };
  }, []);

  if (hidden) return null;

  return (
    <div
      data-splash
      className={[
        'splash-overlay fixed inset-0 z-[120] flex flex-col items-center justify-center',
        'bg-[#010714] transition-[opacity,transform] duration-500 ease-out',
        fading ? 'pointer-events-none scale-[1.03] opacity-0' : 'opacity-100',
      ].join(' ')}
    >
      {/* ambient glows (mirror the hero fallback) */}
      <div aria-hidden="true" className="absolute inset-0 overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(60%_75%_at_18%_28%,rgba(132,86,252,0.16),transparent_70%)]" />
        <div className="absolute inset-0 bg-[radial-gradient(55%_70%_at_82%_62%,rgba(48,192,240,0.13),transparent_72%)]" />
        <div className="absolute inset-0 bg-[radial-gradient(45%_55%_at_45%_92%,rgba(46,240,200,0.06),transparent_75%)]" />
      </div>

      <div className="relative flex flex-col items-center">
        <div className="splash-anim splash-glow relative">
          <LogoMark
            title={null}
            className="h-16 w-16 drop-shadow-[0_0_28px_rgba(96,86,252,0.55)]"
          />
        </div>

        <div dir="ltr" className="splash-anim mt-5 flex flex-col items-center">
          <span className="font-nexora text-[15px] font-bold tracking-[0.4em] text-white">
            NEXORA
          </span>
          <span className="mt-1.5 bg-gradient-to-r from-[#30C0F0] via-[#6090F0] to-[#9048F0] bg-clip-text text-[10px] font-medium uppercase tracking-[3px] text-transparent">
            AI Automation
          </span>

          <div className="mt-9 flex w-56 flex-col items-center gap-3">
            <div className="h-[3px] w-full overflow-hidden rounded-full bg-white/10">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#30C0F0] via-[#6090F0] to-[#9048F0] shadow-[0_0_12px_rgba(96,144,240,0.8)] transition-[width] duration-150 ease-out"
                style={{ width: `${progress}%` }}
              />
            </div>
            <span className="font-mono text-[11px] tabular-nums text-white/50">
              {progress}%
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}

import * as React from 'react';
import { BRAND } from '@/config/brand';
import { cn } from '@/lib/utils/cn';

/**
 * Brand identity components. The mark is a pure-SVG geometric "T"
 * with a gold gradient on navy — no raster assets required.
 */

const GRADIENT_ID = 'brand-logo-gradient';

function GradientDefs() {
  return (
    <defs>
      <linearGradient id={GRADIENT_ID} x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor="#E9C97D" />
        <stop offset="55%" stopColor="#C9A24B" />
        <stop offset="100%" stopColor="#A87E2C" />
      </linearGradient>
    </defs>
  );
}

export interface LogoMarkProps extends React.SVGProps<SVGSVGElement> {
  title?: string | null;
}

/** Icon-only mark: gold geometric T. */
export function LogoMark({ title = BRAND.name, className, ...props }: LogoMarkProps) {
  return (
    <svg
      viewBox="0 0 32 32"
      className={cn('h-9 w-9', className)}
      role={title ? 'img' : 'presentation'}
      aria-hidden={title ? undefined : true}
      aria-label={title ?? undefined}
      {...props}
    >
      <GradientDefs />
      <rect x="2.5" y="2.5" width="27" height="27" rx="7" fill="#0A1128" />
      <rect
        x="2.5"
        y="2.5"
        width="27"
        height="27"
        rx="7"
        fill="none"
        stroke={`url(#${GRADIENT_ID})`}
        strokeOpacity="0.55"
        strokeWidth="1.4"
      />
      <path
        d="M7.5 10.2h17v3.4h-6.7V25h-3.6V13.6H7.5z"
        fill={`url(#${GRADIENT_ID})`}
      />
    </svg>
  );
}

export interface LogoProps {
  tone?: 'onDark' | 'onLight';
  showTagline?: boolean;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
  markOnly?: boolean;
}

const markSizes = {
  sm: 'h-8 w-8',
  md: 'h-9 w-9',
  lg: 'h-11 w-11',
} as const;

const wordSizes = {
  sm: 'text-[18px]',
  md: 'text-[22px]',
  lg: 'text-[28px]',
} as const;

/** Full lockup: mark + wordmark (+ optional tagline). */
export function Logo({
  tone = 'onDark',
  showTagline = false,
  size = 'md',
  className,
  markOnly = false,
}: LogoProps) {
  const textClass = tone === 'onDark' ? 'text-white' : 'text-foreground';
  const taglineClass = tone === 'onDark' ? 'text-white/50' : 'text-muted-foreground';

  return (
    <span className={cn('inline-flex items-center gap-2.5', className)}>
      <LogoMark title={null} className={markSizes[size]} />
      {!markOnly && (
        <span className="flex flex-col items-start leading-none">
          <span
            dir="ltr"
            className={cn(
              'font-brand font-bold tracking-[0.5px] leading-none',
              wordSizes[size],
              textClass
            )}
          >
            {BRAND.name}
          </span>
          {showTagline && (
            <span
              className={cn(
                'mt-1 text-[10px] font-medium tracking-[2px] leading-none',
                taglineClass
              )}
            >
              {BRAND.taglineAr}
            </span>
          )}
        </span>
      )}
    </span>
  );
}

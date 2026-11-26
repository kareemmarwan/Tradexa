import * as React from 'react';
import type { LucideIcon } from 'lucide-react';

/**
 * Brand gradient icon system.
 *
 * A single gold brand gradient is defined once as an SVG <linearGradient>
 * sprite and injected at the root layout. Every lucide icon is recolored
 * via CSS `stroke: url(#id)` (see globals.css).
 */

export const BRAND_ICON_GRADIENT_ID = 'brand-icon-gradient';

/** Brand gradient stops (top-left -> bottom-right). */
export const BRAND_ICON_GRADIENT = {
  from: '#E9C97D',
  mid: '#C9A24B',
  to: '#A87E2C',
} as const;

/**
 * Hidden SVG sprite holding the shared gradient definition.
 * Render ONCE per page (in the root layout).
 * Uses h-0/w-0 instead of display:none so the gradient stays referenceable
 * in all browsers (Safari included) and works with SSR hydration.
 */
export function GradientIconDefs() {
  return (
    <svg
      aria-hidden="true"
      focusable="false"
      className="pointer-events-none absolute h-0 w-0 overflow-hidden"
    >
      <defs>
        <linearGradient
          id={BRAND_ICON_GRADIENT_ID}
          x1="0%"
          y1="0%"
          x2="100%"
          y2="100%"
        >
          <stop offset="0%" stopColor={BRAND_ICON_GRADIENT.from} />
          <stop offset="50%" stopColor={BRAND_ICON_GRADIENT.mid} />
          <stop offset="100%" stopColor={BRAND_ICON_GRADIENT.to} />
        </linearGradient>
      </defs>
    </svg>
  );
}

export interface GradientIconProps extends React.SVGProps<SVGSVGElement> {
  /** Lucide icon component to render with the brand gradient stroke. */
  icon: LucideIcon;
}

/**
 * Explicit gradient icon wrapper. Renders any lucide icon with the brand
 * gradient applied to its stroke, preserving the icon's own viewBox,
 * strokeWidth, line caps and alignment (all props pass through).
 */
export function GradientIcon({ icon: Icon, ...props }: GradientIconProps) {
  return <Icon stroke={`url(#${BRAND_ICON_GRADIENT_ID})`} {...props} />;
}

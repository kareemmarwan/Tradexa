import { cn } from '@/lib/utils/cn';
import { formatDate, formatNumber, type SupportedLocale } from '@/lib/utils/format';

export interface CurvePoint {
  date: string; // YYYY-MM-DD
  value: number;
}

/**
 * Static SVG area chart for balance/equity snapshots.
 * Pure presentation — receives pre-filtered points. Hover tooltips are
 * skipped intentionally: the numbers table below the chart is the
 * authoritative data view (accessible, keyboard friendly).
 */
export function EquityCurve({
  points,
  locale,
  className,
}: {
  points: CurvePoint[];
  locale: SupportedLocale;
  className?: string;
}) {
  if (points.length === 0) {
    return (
      <div className="flex h-48 items-center justify-center rounded-xl border border-dashed border-border text-small text-muted-foreground">
        {formatNumber(0, locale).replace('0', '—')}
      </div>
    );
  }

  const values = points.map((p) => p.value);
  const min = Math.min(...values);
  const max = Math.max(...values);
  const range = max - min || Math.abs(max) || 1;
  const pad = range * 0.08;

  const W = 100;
  const H = 60;
  const toY = (v: number) => H - ((v - (min - pad)) / (range + pad * 2)) * H;

  const coords = points.map((p, i) => ({
    x: (i / Math.max(points.length - 1, 1)) * W,
    y: toY(p.value),
  }));

  const linePath = coords.map((c, i) => `${i === 0 ? 'M' : 'L'}${c.x.toFixed(2)},${c.y.toFixed(2)}`).join(' ');
  const areaPath = `${linePath} L${W},${H} L0,${H} Z`;

  const first = points[0]!;
  const last = points[points.length - 1]!;

  return (
    <figure className={cn('rounded-xl border border-white/[0.06] bg-card p-4', className)}>
      <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" className="h-44 w-full" role="img" aria-label="balance curve">
        <defs>
          <linearGradient id="equity-fill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="rgba(201,162,75,0.25)" />
            <stop offset="100%" stopColor="rgba(201,162,75,0)" />
          </linearGradient>
        </defs>
        <path d={areaPath} fill="url(#equity-fill)" />
        <path d={linePath} fill="none" stroke="#C9A24B" strokeWidth="0.8" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
        <line x1="0" y1={toY(values[0]!)} x2={W} y2={toY(values[0]!)} stroke="rgba(148,163,184,0.25)" strokeDasharray="2 2" strokeWidth="0.5" vectorEffect="non-scaling-stroke" />
      </svg>
      <figcaption className="mt-2 flex items-center justify-between text-small text-muted-foreground">
        <span>
          {formatDate(first.date, locale)}{' '}
          <span dir="ltr" className="font-mono tabular-nums">
            ({formatNumber(first.value, locale)})
          </span>
        </span>
        <span>
          {formatDate(last.date, locale)}{' '}
          <span
            dir="ltr"
            className={cn(
              'font-mono font-semibold tabular-nums',
              last.value >= first.value ? 'text-success' : 'text-destructive'
            )}
          >
            ({formatNumber(last.value, locale)})
          </span>
        </span>
      </figcaption>
    </figure>
  );
}

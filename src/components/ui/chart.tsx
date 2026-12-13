import { useId } from "react";
import { cn } from "@/lib/utils";

/**
 * Lightweight SVG area chart (no chart library). Colours follow the theme
 * through currentColor: set text-primary / text-success on the wrapper.
 */
export function AreaChart({
  data,
  labels,
  height = 260,
  className,
  formatValue = (v) => v.toLocaleString("en-IN"),
}: {
  data: number[];
  labels?: string[];
  height?: number;
  className?: string;
  formatValue?: (v: number) => string;
}) {
  const id = useId();
  const width = 800;
  const pad = { top: 12, right: 8, bottom: labels ? 28 : 8, left: 56 };
  const min = Math.min(...data);
  const max = Math.max(...data);
  const span = max - min || 1;
  const lo = min - span * 0.1;
  const hi = max + span * 0.1;
  const innerW = width - pad.left - pad.right;
  const innerH = height - pad.top - pad.bottom;
  const x = (i: number) => pad.left + (i / Math.max(1, data.length - 1)) * innerW;
  const y = (v: number) => pad.top + (1 - (v - lo) / (hi - lo)) * innerH;

  const line = data.map((v, i) => `${i === 0 ? "M" : "L"}${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(" ");
  const area = `${line} L${x(data.length - 1)},${pad.top + innerH} L${x(0)},${pad.top + innerH} Z`;
  const ticks = Array.from({ length: 4 }, (_, i) => lo + ((hi - lo) * i) / 3);

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      className={cn("h-auto w-full text-primary", className)}
      role="img"
      aria-label="Chart"
      preserveAspectRatio="none"
    >
      <defs>
        <linearGradient id={id} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0%" stopColor="currentColor" stopOpacity={0.28} />
          <stop offset="100%" stopColor="currentColor" stopOpacity={0} />
        </linearGradient>
      </defs>
      {ticks.map((t) => (
        <g key={t}>
          <line x1={pad.left} x2={width - pad.right} y1={y(t)} y2={y(t)} stroke="var(--line)" strokeDasharray="3 4" />
          <text x={pad.left - 10} y={y(t) + 4} textAnchor="end" fontSize="11" fill="var(--faint)">
            {formatValue(Math.round(t))}
          </text>
        </g>
      ))}
      <path d={area} fill={`url(#${id})`} />
      <path d={line} fill="none" stroke="currentColor" strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
      {labels?.map((l, i) =>
        i % Math.ceil(labels.length / 8) === 0 ? (
          <text key={l + i} x={x(i)} y={height - 8} textAnchor="middle" fontSize="11" fill="var(--faint)">
            {l}
          </text>
        ) : null,
      )}
    </svg>
  );
}

/** Tiny inline trend line for table cells and tiles. */
export function Sparkline({ data, className }: { data: number[]; className?: string }) {
  const w = 80;
  const h = 24;
  const min = Math.min(...data);
  const span = Math.max(...data) - min || 1;
  const d = data
    .map((v, i) => `${i === 0 ? "M" : "L"}${((i / (data.length - 1)) * w).toFixed(1)},${(h - ((v - min) / span) * h).toFixed(1)}`)
    .join(" ");
  return (
    <svg viewBox={`0 0 ${w} ${h}`} className={cn("h-6 w-20", className)} aria-hidden>
      <path d={d} fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinejoin="round" />
    </svg>
  );
}

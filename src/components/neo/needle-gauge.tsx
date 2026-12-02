"use client";

import * as React from "react";

import { cn } from "@/lib/utils";
import { ChartEmpty } from "./chart-empty";
import { PRISM, meaningSlots, useLookColors, useSlotColors, type ChartCardLook } from "./chart-card";

/**
 * neo/ui: a semicircular needle gauge. Colored zones sit on the arc, fine ticks run along the
 * rim, a needle points at the reading, and the zone it is in is named large underneath.
 */

export interface NeedleGaugeZone {
  /** Where the zone ends. The last zone always ends at `max`. */
  to: number;
  label: string;
  /** Any CSS colour. Defaults to amber, green and rose, or the look's own colours. */
  color?: string;
}

export interface NeedleGaugeProps extends Omit<React.ComponentProps<"div">, "children"> {
  /** The reading. null or undefined shows the empty state. */
  value?: number | null;
  min?: number;
  max?: number;
  /** Zones from low to high. Defaults to Low, Steady and High at 35 and 70% of the range. */
  zones?: NeedleGaugeZone[];
  /** What is measured, for the accessible name. */
  label?: string;
  /** A sentence about the reading, under the status. */
  description?: React.ReactNode;
  /** Small readouts under the description. */
  readouts?: { label: string; value: string }[];
  formatValue?: (value: number) => string;
  /** The card look to follow. Defaults to vivid. */
  look?: ChartCardLook;
  /** Any CSS colour, on Plain the zones are steps of it. */
  accent?: string;
  /** Shown when there is no reading. A string becomes the empty state's title. */
  empty?: React.ReactNode;
}

const W = 240;
const H = 140;
const CX = 120;
const CY = 120;
const R = 92;
const T = 9;
const GAP = 0.012;
const START = Math.PI * 1.1;
const SWEEP = Math.PI * 1.2;
const round = (n: number) => Math.round(n * 100) / 100;

function point(t: number, r: number) {
  const angle = START - SWEEP * t;
  return { x: round(CX + r * Math.cos(angle)), y: round(CY - r * Math.sin(angle)) };
}

function arc(t0: number, t1: number, r: number) {
  const a = point(t0, r);
  const b = point(t1, r);
  return `M ${a.x} ${a.y} A ${r} ${r} 0 ${(t1 - t0) * SWEEP > Math.PI ? 1 : 0} 1 ${b.x} ${b.y}`;
}

const DEFAULT_COLORS = ["#f59e0b", "#16a34a", "#f43f5e"];
const REDUCED = "(prefers-reduced-motion: reduce)";

function useReducedMotion() {
  return React.useSyncExternalStore(
    (onChange) => {
      const query = window.matchMedia(REDUCED);
      query.addEventListener("change", onChange);
      return () => query.removeEventListener("change", onChange);
    },
    () => window.matchMedia(REDUCED).matches,
    () => false,
  );
}

function useRisen() {
  const [risen, setRisen] = React.useState(false);
  React.useEffect(() => {
    const frame = requestAnimationFrame(() => requestAnimationFrame(() => setRisen(true)));
    return () => cancelAnimationFrame(frame);
  }, []);
  return risen;
}

const STYLE = `@keyframes needle-gauge-draw{from{stroke-dashoffset:1}}@media (prefers-reduced-motion: reduce){[data-slot^=needle-gauge]{animation:none!important;transition:none!important}}`;

function NeedleGauge({
  value,
  min = 0,
  max = 100,
  zones: zonesProp,
  label = "Reading",
  description,
  readouts,
  formatValue,
  look = "vivid",
  accent = "var(--color-chart-1)",
  empty,
  className,
  ...props
}: NeedleGaugeProps) {
  const colors = useLookColors(look, accent);
  const slots = useSlotColors(look);
  const reduced = useReducedMotion();
  const risen = useRisen();
  const fmt = formatValue ?? ((v: number) => String(Math.round(v)));
  const span = max - min || 1;
  const share = (v: number) => Math.min(1, Math.max(0, (v - min) / span));

  const zones = React.useMemo(() => {
    const list = zonesProp?.length
      ? zonesProp
      : [
          { to: min + span * 0.35, label: "Low" },
          { to: min + span * 0.7, label: "Steady" },
          { to: max, label: "High" },
        ];
    return list.map((zone, i) => ({
      ...zone,
      from: i === 0 ? min : list[i - 1]!.to,
      to: i === list.length - 1 ? max : zone.to,
    }));
  }, [zonesProp, min, max, span]);

  const n = zones.length;
  const zoneColor = (i: number) => {
    const given = zones[i]?.color;
    if (given) return given;
    const t = n === 1 ? 1 : i / (n - 1);
    const mid = 1 - Math.abs(t - 0.5) * 2;
    if (look === "solid") return `rgb(255 255 255 / ${round(0.45 + 0.5 * mid)})`;
    if (slots) return [PRISM.blue, PRISM.cyan, PRISM.magenta][Math.min(2, Math.round(t * 2))]!;
    if (look === "plain") return `color-mix(in oklab, ${colors.main} ${Math.round(35 + 65 * mid)}%, var(--color-card))`;
    return DEFAULT_COLORS[Math.min(2, Math.round(t * 2))]!;
  };

  const reading = typeof value === "number" && Number.isFinite(value) ? value : null;
  if (reading === null) {
    return (
      <div data-slot="needle-gauge" data-state="empty" className={cn("w-full", className)} {...props}>
        {typeof empty === "string" || empty == null ? <ChartEmpty title={(empty as string | undefined) ?? "No reading yet"} /> : empty}
      </div>
    );
  }

  const t = share(reading);
  const current = Math.max(0, zones.findIndex((z) => reading <= z.to));
  const zone = zones[current]!;
  const ink = look === "solid" ? "#ffffff" : "var(--color-foreground)";
  const deg = round((((risen || reduced ? t : 0) - 0.5) * SWEEP * 180) / Math.PI);
  const ticks = Array.from({ length: 25 }, (_, i) => i / 24);

  return (
    <div data-slot="needle-gauge" className={cn("@container grid w-full min-w-0 justify-items-center gap-3 text-center", meaningSlots(look), className)} {...props}>
      <style>{STYLE}</style>
      <div
        role="img"
        aria-label={`${label} ${fmt(reading)}, ${zone.label}. Zones: ${zones.map((z) => `${z.label} ${fmt(z.from)} to ${fmt(z.to)}`).join(", ")}.`}
        className="relative w-full max-w-[20rem]"
      >
        <svg viewBox={`0 0 ${W} ${H}`} className="block w-full overflow-visible" aria-hidden="true">
          {ticks.map((p, i) => {
            const major = i % 6 === 0;
            const a = point(p, R + T / 2 + 5);
            const b = point(p, R + T / 2 + (major ? 11 : 8));
            return <line key={i} x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke="var(--color-muted-foreground)" strokeOpacity={major ? 0.8 : 0.5} strokeWidth={major ? 1.4 : 1} />;
          })}
          {zones.map((z, i) => {
            const a = share(z.from) + (i === 0 ? 0 : GAP);
            const b = share(z.to) - (i === n - 1 ? 0 : GAP);
            if (b <= a) return null;
            const on = i === current;
            const color = zoneColor(i);
            return (
              <path
                key={`${z.label}-${i}`}
                data-slot="needle-gauge-zone"
                data-state={on ? "active" : "rest"}
                d={arc(a, b, R)}
                fill="none"
                stroke={on ? color : `color-mix(in oklab, ${color} 50%, var(--color-card))`}
                strokeWidth={on ? T + 2 : T}
                strokeLinecap="butt"
                pathLength={1}
                strokeDasharray="1 1"
                style={{ animation: `needle-gauge-draw 520ms cubic-bezier(0.2,0.8,0.2,1) ${i * 110}ms both` }}
              />
            );
          })}
          <g
            data-slot="needle-gauge-needle"
            style={{
              transform: `rotate(${deg}deg)`,
              transformOrigin: `${CX}px ${CY}px`,
              transformBox: "view-box",
              transition: "transform 760ms cubic-bezier(0.34, 1.3, 0.64, 1)",
            }}
          >
            <path d={`M ${CX - 2.2} ${CY} L ${CX} ${CY - (R - 6)} L ${CX + 2.2} ${CY} Z`} fill={ink} />
            <rect x={CX - 3} y={CY + 2} width={6} height={14} rx={2} fill={ink} />
          </g>
          <circle cx={CX} cy={CY} r={6} fill="var(--color-card)" stroke={ink} strokeWidth={2.4} />
          <g className="fill-muted-foreground" style={{ fontSize: 10 }}>
            <text x={point(0, R).x} y={CY + 20} textAnchor="middle">
              {fmt(min)}
            </text>
            <text x={point(1, R).x} y={CY + 20} textAnchor="middle">
              {fmt(max)}
            </text>
          </g>
        </svg>
      </div>

      <div className="grid gap-1">
        <p data-slot="needle-gauge-status" className="inline-flex items-center justify-center gap-2 text-[length:clamp(1.5rem,9cqw,2.25rem)] leading-none font-semibold tracking-[-0.02em]">
          {zone.label}
        </p>
        <p className="text-xs text-muted-foreground tabular-nums">
          {label} {fmt(reading)}
        </p>
      </div>

      {description ? <p className="max-w-[34ch] text-sm text-muted-foreground">{description}</p> : null}

      {readouts?.length ? (
        <ul className="flex flex-wrap justify-center gap-2">
          {readouts.map((r) => (
            <li key={r.label} className="rounded-md border border-border px-2.5 py-1 text-xs text-muted-foreground">
              {r.label} <span className="font-semibold text-foreground tabular-nums">{r.value}</span>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}

export { NeedleGauge };

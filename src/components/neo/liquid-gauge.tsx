"use client";

import * as React from "react";

import { cn } from "@/lib/utils";

import { deepFill, lightInkOn, lookVariant, useLookColors, useSlotColors, type ChartCardLook } from "./chart-card";

/**
 * neo/ui: a round flask or an upright tank filled to a value with slowly moving liquid. The figure
 * is drawn twice and clipped at the surface, so it keeps its contrast over the liquid and over the
 * empty part, and an optional target line marks where the level should reach.
 */
export interface LiquidGaugeProps extends Omit<React.ComponentProps<"div">, "children"> {
  /** The reading. null or a non-finite number shows the empty state. */
  value: number | null;
  /** The full mark. Defaults to 100. */
  max?: number;
  /** A level to reach, in the same units as value. Draws a line across the vessel. */
  target?: number;
  /** "circle" is a round flask, "tank" an upright tank with rounded corners. */
  shape?: "circle" | "tank";
  /** Height in pixels. A tank is 0.62 of this wide. Shrinks to fit narrow containers. Defaults to 176. */
  size?: number;
  /** Name under the figure, and the start of the accessible name. */
  label?: string;
  /** The big figure. Defaults to the share of max as a whole percent. */
  formatValue?: (value: number, max: number) => string;
  /** Amounts in the tooltip and the accessible name. Defaults to grouped digits. */
  formatAmount?: (value: number) => string;
  /** Wave height in pixels. 0 draws a flat surface. Defaults to 6. */
  waveHeight?: number;
  /** Move the surface and ease the level to each new value. Off, or under reduced motion, the level sits still. */
  animate?: boolean;
  /** Text in the empty state. Defaults to "No reading". */
  emptyText?: string;
  /** Show the hover and focus tooltip. Defaults to true. */
  tooltip?: boolean;
  /** The card look to follow. Defaults to vivid. */
  look?: ChartCardLook;
  /** Any CSS colour. Defaults to the first chart colour. */
  accent?: string;
}

const LEVEL_MS = 720;
const round = (n: number) => Math.round(n * 100) / 100;
const grouped = new Intl.NumberFormat(undefined, { maximumFractionDigits: 1 });

const useIsomorphicLayoutEffect = typeof window === "undefined" ? React.useEffect : React.useLayoutEffect;

function useReducedMotion() {
  return React.useSyncExternalStore(
    (onChange) => {
      const query = window.matchMedia("(prefers-reduced-motion: reduce)");
      query.addEventListener("change", onChange);
      return () => query.removeEventListener("change", onChange);
    },
    () => window.matchMedia("(prefers-reduced-motion: reduce)").matches,
    () => false,
  );
}

/** A sine surface across [from, to], closed far below so it fills whatever sits under it. */
function wavePath(from: number, to: number, period: number, amplitude: number, depth: number) {
  const step = period / 16;
  let d = `M ${round(from)} ${round(amplitude * Math.sin(0))}`;
  for (let x = from + step; x <= to + step / 2; x += step) {
    d += ` L ${round(x)} ${round(amplitude * Math.sin(((x - from) / period) * Math.PI * 2))}`;
  }
  return `${d} L ${round(to)} ${round(depth)} L ${round(from)} ${round(depth)} Z`;
}

function useTones(look: ChartCardLook, accent: string) {
  const colors = useLookColors(look, accent);
  const slots = useSlotColors(look);
  if (look === "solid") {
    const liquid = `color-mix(in oklab, #ffffff 86%, ${colors.accent})`;
    return {
      liquid,
      back: "rgb(255 255 255 / 0.32)",
      track: "rgb(255 255 255 / 0.1)",
      rim: "rgb(255 255 255 / 0.55)",
      text: "#ffffff",
      textOnLiquid: `color-mix(in oklab, ${colors.accent} 45%, #0b1220)`,
      line: "rgb(255 255 255 / 0.9)",
      gap: "rgb(255 255 255 / 0.28)",
    };
  }
  const main = colors.main;
  // The liquid carries the figure, so it is deepened until light text reads on it.
  const liquid = deepFill(`color-mix(in oklab, ${main} 80%, var(--color-card))`);
  return {
    liquid,
    // The back wave takes the look's second colour on the palette looks, the same hue otherwise.
    back: `color-mix(in oklab, ${slots ? colors.series[1] : main} 26%, var(--color-card))`,
    track: `color-mix(in oklab, ${main} 9%, var(--color-card))`,
    rim: `color-mix(in oklab, ${main} 42%, var(--color-card))`,
    text: look === "vivid" ? colors.ink : "var(--color-foreground)",
    textOnLiquid: lightInkOn(liquid),
    line: "color-mix(in oklab, var(--color-foreground) 70%, transparent)",
    gap: `color-mix(in oklab, ${main} 32%, var(--color-card))`,
  };
}

function LiquidGauge({
  value,
  max = 100,
  target,
  shape = "circle",
  size = 176,
  label,
  formatValue,
  formatAmount = (n) => grouped.format(n),
  waveHeight = 6,
  animate = true,
  emptyText = "No reading",
  tooltip = true,
  look = "vivid",
  accent = "var(--color-chart-1)",
  className,
  style,
  onPointerEnter,
  onPointerLeave,
  onFocus,
  onBlur,
  ...props
}: LiquidGaugeProps) {
  const id = `lg${React.useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;
  const tones = useTones(look, accent);
  const ticks = lookVariant(look) === "ticks";
  const reduced = useReducedMotion();
  const moving = animate && !reduced;

  const empty = value == null || !Number.isFinite(value);
  const safeMax = max > 0 ? max : 100;
  const fraction = empty ? 0 : Math.min(1, Math.max(0, value / safeMax));
  const state = empty ? "empty" : value >= safeMax ? "full" : "filled";

  // Geometry, in the viewBox's own units (pixels at full size).
  const H = size;
  const W = shape === "tank" ? Math.round(size * 0.62) : size;
  const rimWidth = Math.max(1.5, size * 0.012);
  const inset = Math.max(4, size * 0.045);
  const cx = W / 2;
  const cy = H / 2;
  const radius = H / 2 - rimWidth / 2;
  const innerR = radius - inset;
  const corner = Math.min(W * 0.22, 20);
  const top = shape === "tank" ? inset + rimWidth : cy - innerR;
  const bottom = shape === "tank" ? H - inset - rimWidth : cy + innerR;
  const left = shape === "tank" ? inset + rimWidth : cx - innerR;
  const right = shape === "tank" ? W - inset - rimWidth : cx + innerR;
  const span = right - left;
  const amplitude = Math.max(0, waveHeight);
  // The mean surface runs from a crest below the floor to a trough above the top, so empty and
  // full read as empty and full while the surface keeps moving.
  const levelAt = (f: number) => bottom + amplitude - f * (bottom - top + amplitude * 2);

  const frontPeriod = span * 0.92;
  const backPeriod = span * 1.24;
  const depth = H * 2;
  const front = wavePath(left - frontPeriod * 2, right + frontPeriod, frontPeriod, amplitude, depth);
  const back = wavePath(left - backPeriod * 2, right + backPeriod, backPeriod, amplitude, depth);

  const frontRef = React.useRef<SVGPathElement>(null);
  const backRef = React.useRef<SVGPathElement>(null);
  const clipRef = React.useRef<SVGPathElement>(null);
  const rootRef = React.useRef<HTMLDivElement>(null);
  const level = React.useRef({ shown: 0, from: 0, to: fraction, start: 0 });
  const phase = React.useRef(0);

  const paint = (f: number, t: number) => {
    const y = levelAt(f);
    const frontX = -((t * 0.034) % frontPeriod);
    const backX = (t * 0.022) % backPeriod - backPeriod;
    const frontT = `translate(${round(frontX)} ${round(y)})`;
    frontRef.current?.setAttribute("transform", frontT);
    clipRef.current?.setAttribute("transform", frontT);
    backRef.current?.setAttribute("transform", `translate(${round(backX)} ${round(y - amplitude * 0.6 * Math.min(1, f * 8))})`);
  };
  // Effects read the latest geometry through a ref, so a resize never restarts the motion.
  const paintRef = React.useRef(paint);
  useIsomorphicLayoutEffect(() => {
    paintRef.current = paint;
  });

  // A new value eases from wherever the level is now. The first one rises from empty.
  const mounted = React.useRef(false);
  useIsomorphicLayoutEffect(() => {
    const now = performance.now();
    const current = level.current;
    if (!moving) {
      level.current = { shown: fraction, from: fraction, to: fraction, start: now };
    } else {
      level.current = { shown: current.shown, from: mounted.current ? current.shown : 0, to: fraction, start: now };
    }
    mounted.current = true;
    paintRef.current(level.current.from, phase.current);
  }, [fraction, moving, size, shape, waveHeight]);

  const [visible, setVisible] = React.useState(true);
  React.useEffect(() => {
    const node = rootRef.current;
    if (!node || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver((entries) => setVisible(entries.some((e) => e.isIntersecting)));
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  React.useEffect(() => {
    if (!moving) {
      paintRef.current(fraction, 0);
      return;
    }
    if (!visible) {
      // Off screen the level jumps to its value and the surface rests.
      level.current = { ...level.current, shown: level.current.to, from: level.current.to };
      paintRef.current(level.current.to, phase.current);
      return;
    }
    let frame = 0;
    let last = performance.now();
    const tick = (now: number) => {
      if (!document.hidden) phase.current += now - last;
      last = now;
      const l = level.current;
      const p = Math.min(1, (now - l.start) / LEVEL_MS);
      l.shown = l.from + (l.to - l.from) * (1 - (1 - p) ** 3);
      paintRef.current(l.shown, phase.current);
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [moving, visible, fraction, size, shape, waveHeight]);

  const [open, setOpen] = React.useState(false);
  const percent = Math.round(fraction * 100);
  const figure = empty ? emptyText : formatValue ? formatValue(value, safeMax) : `${percent}%`;
  const hasTarget = !empty && target != null && Number.isFinite(target);
  const targetFraction = hasTarget ? Math.min(1, Math.max(0, target / safeMax)) : 0;
  const gap = hasTarget ? target - value : 0;
  const targetText = hasTarget
    ? gap > 0
      ? `${formatAmount(gap)} below target of ${formatAmount(target)}`
      : gap < 0
        ? `${formatAmount(-gap)} above target of ${formatAmount(target)}`
        : `at target of ${formatAmount(target)}`
    : "";
  const name = [
    label,
    empty ? emptyText : `${formatAmount(value)} of ${formatAmount(safeMax)}, ${percent}% full`,
    targetText,
  ]
    .filter(Boolean)
    .join(", ");

  const vessel =
    shape === "tank" ? (
      <rect x={left} y={top} width={span} height={bottom - top} rx={Math.max(2, corner - inset)} />
    ) : (
      <circle cx={cx} cy={cy} r={innerR} />
    );

  // The target line, cut to the vessel's width at that height.
  const targetY = levelAt(targetFraction);
  const half = shape === "tank" ? span / 2 : Math.sqrt(Math.max(0, innerR ** 2 - (targetY - cy) ** 2));

  const figureSize = Math.round(H * (shape === "tank" ? 0.17 : 0.2));
  const labelSize = Math.max(11, Math.round(H * 0.072));
  const figureY = label ? cy + figureSize * 0.18 : cy + figureSize * 0.35;
  const labelY = figureY + labelSize * 1.6;
  const text = (fill: string, halo?: string) => (
    <g
      aria-hidden="true"
      textAnchor="middle"
      style={{ fill, ...(halo ? { stroke: halo, strokeWidth: 4, strokeLinejoin: "round", paintOrder: "stroke" } : {}) }}
    >
      <text
        x={cx}
        y={figureY}
        className="tabular-nums"
        style={{ fontSize: empty ? labelSize * 1.15 : figureSize, fontWeight: empty ? 500 : 650, letterSpacing: "-0.02em" }}
      >
        {figure}
      </text>
      {label ? (
        <text x={cx} y={labelY} style={{ fontSize: labelSize, fontWeight: 500 }}>
          {label}
        </text>
      ) : null}
    </g>
  );

  const show = tooltip && open;

  return (
    <div
      ref={rootRef}
      data-slot="liquid-gauge"
      data-state={state}
      data-shape={shape}
      role="img"
      aria-label={name}
      tabIndex={tooltip ? 0 : undefined}
      {...props}
      onPointerEnter={(event) => {
        setOpen(true);
        onPointerEnter?.(event);
      }}
      onPointerLeave={(event) => {
        setOpen(false);
        onPointerLeave?.(event);
      }}
      onFocus={(event) => {
        setOpen(true);
        onFocus?.(event);
      }}
      onBlur={(event) => {
        setOpen(false);
        onBlur?.(event);
      }}
      style={{ width: W, maxWidth: "100%", ...style }}
      className={cn(
        "relative inline-block shrink-0 rounded-4xl outline-none focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-solid focus-visible:outline-[color:var(--color-foreground)]",
        shape === "circle" && "rounded-full",
        className,
      )}
    >
      <svg viewBox={`0 0 ${W} ${H}`} width="100%" className="block h-auto overflow-visible select-none" aria-hidden="true">
        <defs>
          <clipPath id={`${id}-vessel`}>{vessel}</clipPath>
          <clipPath id={`${id}-liquid`}>
            <path ref={clipRef} d={front} />
          </clipPath>
          {ticks ? (
            <pattern id={`${id}-ticks`} width="8" height="5" patternUnits="userSpaceOnUse">
              <rect width="8" height="5" style={{ fill: tones.gap }} />
              <rect width="8" height="3" style={{ fill: tones.liquid }} />
            </pattern>
          ) : null}
        </defs>

        {shape === "tank" ? (
          <rect
            x={rimWidth / 2}
            y={rimWidth / 2}
            width={W - rimWidth}
            height={H - rimWidth}
            rx={corner}
            style={{ fill: "none", stroke: tones.rim, strokeWidth: rimWidth }}
          />
        ) : (
          <circle cx={cx} cy={cy} r={radius} style={{ fill: "none", stroke: tones.rim, strokeWidth: rimWidth }} />
        )}

        <g clipPath={`url(#${id}-vessel)`}>
          <rect x={0} y={0} width={W} height={H} style={{ fill: tones.track }} />
          {empty ? null : (
            <>
              <path ref={backRef} data-slot="liquid-gauge-back" d={back} style={{ fill: tones.back }} />
              <path
                ref={frontRef}
                data-slot="liquid-gauge-liquid"
                d={front}
                style={{ fill: ticks ? `url(#${id}-ticks)` : tones.liquid }}
              />
            </>
          )}
          {hasTarget ? (
            <line
              data-slot="liquid-gauge-target"
              x1={round(cx - half)}
              x2={round(cx + half)}
              y1={round(targetY)}
              y2={round(targetY)}
              style={{ stroke: tones.line, strokeWidth: 1.5 }}
            />
          ) : null}
          {text(empty ? "var(--color-muted-foreground)" : tones.text)}
          {empty ? null : (
            <g clipPath={`url(#${id}-liquid)`}>{text(tones.textOnLiquid, ticks ? tones.liquid : undefined)}</g>
          )}
        </g>

        {hasTarget ? (
          // A notch on the rim, so the target reads at a glance even where text covers the line.
          <path
            d={`M ${round(cx + half + inset * 0.4)} ${round(targetY)} l ${round(inset + rimWidth)} ${round(-4)} v 8 Z`}
            style={{ fill: tones.line }}
          />
        ) : null}
      </svg>

      {show ? (
        <div
          role="presentation"
          data-slot="liquid-gauge-tooltip"
          className="pointer-events-none absolute bottom-full left-1/2 z-30 mb-2 -translate-x-1/2 rounded-lg border bg-[var(--color-popover)] [--foreground:var(--color-popover-foreground)] [--muted-foreground:color-mix(in_oklab,var(--color-popover-foreground)_72%,transparent)] [--color-foreground:var(--color-popover-foreground)] [--color-muted-foreground:color-mix(in_oklab,var(--color-popover-foreground)_72%,transparent)] px-3 py-2 text-xs whitespace-nowrap text-[var(--color-popover-foreground)] shadow-lg shadow-black/5"
          style={{ borderColor: "color-mix(in oklab, var(--popover-foreground) 16%, transparent)" }}
        >
          {label ? <p className="font-medium">{label}</p> : null}
          {empty ? (
            <p>{emptyText}</p>
          ) : (
            <>
              <p className="tabular-nums">
                {formatAmount(value)} of {formatAmount(safeMax)} <span className="text-[color:color-mix(in_oklab,var(--popover-foreground)_72%,transparent)]">({percent}%)</span>
              </p>
              {hasTarget ? <p className="tabular-nums">{targetText.charAt(0).toUpperCase() + targetText.slice(1)}</p> : null}
            </>
          )}
        </div>
      ) : null}
    </div>
  );
}

export { LiquidGauge };

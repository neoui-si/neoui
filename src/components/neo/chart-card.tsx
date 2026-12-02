"use client";

import * as React from "react";

import { cn } from "@/lib/utils";
import { type NumberFormat } from "./metric-format";
import { DeltaBadge } from "./delta-badge";
import { Heading } from "./heading";
import { DEFAULT_COMPACT_FROM, MetricValue } from "./metric-value";
import { PeriodTabs, type PeriodOption } from "./period-tabs";
import { chartPalettePresets, chartPaletteVars, useChartPalette } from "./chart-palette";

/**
 * neo/ui: a card that frames one chart with the figure it explains. The header holds the
 * metric name, its current value, the change against the previous period and an optional
 * period switch; the chart sits below and the footer carries the source or a note.
 */

const COUNT_MS = 700;
const REDUCED_MOTION = "(prefers-reduced-motion: reduce)";

/**
 * The number to show for `value`. With `enabled`, it counts up from zero the first time the card
 * is a third in view, then eases from the old value to the new one when `value` changes.
 */
function useCountedValue(
  value: number | string | undefined,
  enabled: boolean,
  ref: React.RefObject<HTMLElement | null>,
) {
  const target = typeof value === "number" ? value : undefined;
  // The real value shows until the first animation frame, so a paused or hidden page never
  // rests on zero.
  const [shown, setShown] = React.useState(target);
  const [seen, setSeen] = React.useState(!enabled);
  const from = React.useRef(enabled ? 0 : (target ?? 0));

  React.useEffect(() => {
    if (seen) return;
    const node = ref.current;
    if (!node || typeof IntersectionObserver === "undefined") {
      setSeen(true);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) setSeen(true);
      },
      { threshold: 0.33 },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [seen, ref]);

  React.useEffect(() => {
    if (target === undefined || !seen) return;
    if (!enabled || window.matchMedia(REDUCED_MOTION).matches) {
      from.current = target;
      setShown(target);
      return;
    }
    const origin = from.current;
    const start = performance.now();
    let frame = 0;
    const step = (now: number) => {
      const progress = Math.min(1, (now - start) / COUNT_MS);
      const next = origin + (target - origin) * (1 - (1 - progress) ** 3);
      from.current = next;
      setShown(next);
      if (progress < 1) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [target, enabled, seen]);

  return target === undefined ? value : (shown ?? target);
}
export interface ChartCardProps extends Omit<
  React.ComponentProps<"section">,
  "title"
> {
  /** Metric name, e.g. "Total revenue". Rendered as the card's heading. */
  title: string;
  /** One line of context under the title, e.g. "All workspaces". */
  description?: React.ReactNode;
  /** Current value. Numbers are formatted with `format`; strings render as-is. */
  value?: number | string;
  format?: NumberFormat;
  /** ISO 4217 code, used when `format` is "currency". */
  currency?: string;
  /** Caps the decimals shown, e.g. 0 for whole dollars. */
  maximumFractionDigits?: number;
  /** neo/ui: a unit after the value, such as "MWh", which counts up with it. */
  suffix?: string;
  /**
   * Count the value up from zero when the card first comes into view, and ease to each new value
   * after that (for example on a period switch). Skipped under reduced motion.
   */
  animateValue?: boolean;
  /** Fractional change vs. the previous period, e.g. 0.124 for +12.4%. */
  delta?: number;
  /** Context for the delta, e.g. "vs. last month". */
  deltaLabel?: string;
  /** Treat a decrease as good and an increase as bad (costs, churn, latency). */
  invertDelta?: boolean;
  /** Period options. With two or more, a switch appears in the header. */
  periods?: PeriodOption[];
  period?: string;
  onPeriodChange?: (period: string) => void;
  /** Extra header control, such as a menu, placed after the period switch. */
  action?: React.ReactNode;
  /** Source, legend or a note below the chart. */
  footer?: React.ReactNode;
  /**
   * neo/ui: the card's surface. "plain" is the quiet default, flat with a border like every Ink
   * resting surface; "vivid" is a white card with soft depth and a tinted icon tile; "night" is a
   * dark card that keeps its dark palette on a light page; "ticks" tints the whole card with the
   * accent and sets controls on it as white chips; "solid" fills the card with a darkened accent;
   * "prism" is a white card with navy text (deep navy when the site is dark) whose cards draw in
   * `PRISM` violet, cyan and magenta; "spectrum" is a deep navy card with neon cyan, violet and
   * red in either site theme; "sunset" is a white card (deep plum when the site is dark) with
   * pink-to-amber fills; "palette" draws in the colours of the nearest `ChartPalette`, so people
   * can pick their own.
   * Cards draw their columns to match with `lookVariant` and `lookFill`: fine ticks on "ticks", flat on
   * plain, gradients on the rest.
   */
  look?: ChartCardLook;
  /** Any CSS colour for the icon tile and the tint. Pass the same colour to the chart. */
  accent?: string;
  /** An icon shown in a tile before the title. */
  icon?: React.ReactNode;
  /** The chart. */
  children: React.ReactNode;
}

/**
 * Black or white text for a fill, whichever has more contrast on it. The switch sits at luminance 0.179, where
 * black and white tie; switching on OKLCH lightness instead put black on saturated reds such as #dc2626 (4.34:1,
 * white reads 4.83:1).
 */
export function inkOn(fill: string) {
  const t = "clamp(0, (0.1791 - y) * 10000000, 1)";
  return `color(from ${fill} xyz-d65 calc(${t} * 0.9505) ${t} calc(${t} * 1.0891))`;
}

/**
 * A fill for a selected or pressed control that carries light text. Any colour with chroma 0.04 or more is darkened
 * to OKLCH lightness 0.48 at most, so a near-white tint of it reads on top at 6:1 or better. A grey keeps its own
 * lightness. Pair it with `lightInkOn`.
 */
export function deepFill(color: string) {
  // Chroma drops in step with lightness: at full chroma a darkened orange falls outside sRGB and clips to red.
  const l = "min(l, calc(0.48 + clamp(0, (0.04 - c) * 1000, 1) * 0.52))";
  return `oklch(from ${color} ${l} calc(c * ${l} / max(l, 0.001)) h)`;
}

/**
 * Text for a `deepFill`: a near-white tint of the fill's hue, or black on a grey light enough that black reads
 * better. The switch at lightness 0.5636 is where black and white tie on a grey.
 */
export function lightInkOn(fill: string) {
  return `oklch(from ${fill} calc(round(1.0636 - l) * 0.98) calc(round(1.0636 - l) * c * 0.15) h)`;
}

/** neo/ui: the mid-tones chart marks draw from: sky, coral, green, amber, rose, teal. */
export const MID_TONES = ["#0ea5e9", "#f97316", "#16a34a", "#f59e0b", "#f43f5e", "#14b8a6"];

export type ChartCardLook = "plain" | "vivid" | "night" | "ticks" | "solid" | "prism" | "spectrum" | "sunset" | "palette";

/**
 * neo/ui: the Prism look's colours, as CSS variables the card sets: violet, cyan, magenta and blue
 * on a white card with navy text, lighter on a deep navy card when the site is dark. Cards on
 * Prism draw their main series in violet with a cyan top, a second series in cyan, and warnings
 * and highlights in magenta.
 */
export const PRISM = {
  violet: "var(--prism-violet)",
  cyan: "var(--prism-cyan)",
  magenta: "var(--prism-magenta)",
  blue: "var(--prism-blue)",
} as const;

/**
 * neo/ui: Prism's own violet, cyan, magenta and blue, for a chart whose colours carry meaning, such
 * as a stock chart or a gauge. On Sunset the slots turn pink, orange and amber, which read as loss
 * or warning; put this on the chart's wrapper so those charts keep Prism's colours there.
 */
export function meaningSlots(look: ChartCardLook) {
  return look === "sunset"
    ? "[--prism-violet:#6a45e8] [--prism-cyan:#0b9cb4] [--prism-magenta:#c4339a] [--prism-blue:#3f63e0] dark:[--prism-violet:#a990ff] dark:[--prism-cyan:#45d5ea] dark:[--prism-magenta:#f27fd2] dark:[--prism-blue:#86a0ff]"
    : undefined;
}

/** Prism's colours for a card with several series, in order. */
export const prismSeries = [PRISM.violet, PRISM.cyan, PRISM.magenta, PRISM.blue];

/**
 * neo/ui: whether a look draws in the `PRISM` colour slots. Spectrum fills the same four slots
 * with its own colours: periwinkle, sky, orange-red and violet on a white card, and cyan, violet,
 * red and blue on deep navy when the site is dark.
 */
export function usesPrismColors(look: ChartCardLook) {
  return look === "prism" || look === "spectrum" || look === "sunset" || look === "palette";
}

/**
 * neo/ui: whether a card draws in the `PRISM` slots: always on Prism, Spectrum, Sunset and
 * Palette, and on any other look but Solid inside a `ChartPalette`, which fills the slots with its
 * colours. Solid keeps white marks and takes the palette's main colour as its fill.
 */
export function useSlotColors(look: ChartCardLook) {
  const palette = useChartPalette();
  return usesPrismColors(look) || (palette !== null && look !== "solid");
}

/** neo/ui: a card's accent: the palette's main colour on Solid inside a `ChartPalette`, else as given. */
export function useSlotAccent<T extends string | undefined>(look: ChartCardLook, accent: T): T | string {
  const palette = useChartPalette();
  return palette !== null && look === "solid" ? PRISM.violet : accent;
}

// Inside a ChartPalette, the surface looks point the PRISM slots at the palette's colours: the
// light-site ones (dark-site ones when the site is dark), or always the dark ones on Night.
const PALETTE_SLOTS = cn(
  "[--prism-violet:var(--pal-main)] [--prism-cyan:var(--pal-second)] [--prism-magenta:var(--pal-alert)] [--prism-blue:var(--pal-fourth)]",
  "dark:[--prism-violet:var(--pal-main-dark)] dark:[--prism-cyan:var(--pal-second-dark)] dark:[--prism-magenta:var(--pal-alert-dark)] dark:[--prism-blue:var(--pal-fourth-dark)]",
);
const PALETTE_SLOTS_DARK =
  "[--prism-violet:var(--pal-main-dark)] [--prism-cyan:var(--pal-second-dark)] [--prism-magenta:var(--pal-alert-dark)] [--prism-blue:var(--pal-fourth-dark)]";

/**
 * neo/ui: the colours a chart inside a ChartCard should draw with, so it follows the card's look:
 * `accent` for the card itself, `main` for the marks, `peak` for the one that matters, and
 * `series` for several at once.
 */
export function useLookColors(look: ChartCardLook, accent: string) {
  const slots = useSlotColors(look);
  const base = useSlotAccent(look, accent);
  if (look === "solid") {
    return { accent: base as string, main: "#ffffff", peak: "#ffffff", muted: "rgb(255 255 255 / 0.55)", rest: "rgb(255 255 255 / 0.42)", ink: "#ffffff", series: ["#ffffff", "rgb(255 255 255 / 0.8)", "rgb(255 255 255 / 0.62)", "rgb(255 255 255 / 0.48)", "rgb(255 255 255 / 0.36)"] };
  }
  if (slots) {
    return { accent: PRISM.violet as string, main: PRISM.violet as string, peak: PRISM.magenta as string, muted: "var(--color-muted-foreground)", rest: `color-mix(in oklab, ${PRISM.violet} 14%, transparent)`, ink: "var(--color-card-foreground)", series: [...prismSeries, "var(--color-muted-foreground)"] };
  }
  // neo/ui: Plain and Vivid differ in the marks too. Plain keeps to one colour, the accent in steps;
  // Vivid draws every mark in colour, from neo's mid-tones.
  const muted = "var(--color-muted-foreground)";
  if (look === "plain") {
    const step = (p: number) => `color-mix(in oklab, ${base} ${p}%, var(--color-card))`;
    return { accent: base as string, main: base as string, peak: "var(--color-foreground)", muted, rest: step(32), ink: "var(--color-card-foreground)", series: [base as string, step(76), step(56), step(40), step(28)] };
  }
  if (look === "vivid") {
    const lift = (c: string) => `color-mix(in oklab, ${c}, white var(--look-lift, 0%))`;
    const lead = lift(base as string);
    const others = MID_TONES.filter((h) => h.toLowerCase() !== String(base).toLowerCase()).slice(0, 3).map(lift);
    return { accent: base as string, main: lead, peak: "var(--color-foreground)", muted, rest: `color-mix(in oklab, ${lead} 40%, transparent)`, ink: `color-mix(in oklab, ${lead} 72%, var(--color-foreground))`, series: [lead, ...others, muted] };
  }
  // Night lifts a deep accent so marks on the dark card stay readable.
  const main = look === "night" ? `color-mix(in oklab, ${base} 60%, white)` : (base as string);
  const mix = (other: string) => `color-mix(in oklab, ${base} 45%, ${other})`;
  return { accent: base as string, main, peak: "var(--color-foreground)", muted, rest: `color-mix(in oklab, ${main} 42%, transparent)`, ink: "var(--color-card-foreground)", series: [main, mix("#1d4ed8"), mix("#b45309"), mix("#7c3aed"), muted] };
}

/** neo/ui: the bar-chart variant for a card's look: fine ticks on ticks, flat on plain. */
export function lookVariant(look: ChartCardLook): "gradient" | "ticks" | "solid" {
  return look === "ticks" ? "ticks" : look === "plain" ? "solid" : "gradient";
}

/**
 * neo/ui: a CSS background for a hand-built column in a card's look, drawn the way bar-chart draws
 * its own: fine ticks on ticks, one flat colour on plain, `colorTo` (or cyan) into `color` on
 * Prism, `color` into `colorTo` otherwise.
 * A resting column (`rest`) takes `color` at low strength, or fainter ticks on ticks.
 */
export function lookFill(look: ChartCardLook, color: string, colorTo = color, rest = false): string {
  if (look === "ticks") {
    // neo's own mark: a column stacked from fine ticks, like the scale on a meter.
    const tick = `color-mix(in oklab, ${color} ${rest ? 32 : 100}%, transparent)`;
    return `repeating-linear-gradient(to top, ${tick} 0 3px, transparent 3px 5px)`;
  }
  if (usesPrismColors(look)) {
    // A pale lavender rest, and fills that run from cyan at the top into the colour.
    if (rest) return `color-mix(in oklab, ${PRISM.violet} 14%, transparent)`;
    return `linear-gradient(180deg, ${colorTo === color ? `color-mix(in oklab, ${color} 45%, ${PRISM.cyan})` : colorTo}, ${color})`;
  }
  if (rest) return `color-mix(in oklab, ${color} 22%, transparent)`;
  return look === "plain" ? color : `linear-gradient(180deg, ${color}, ${colorTo})`;
}

const LOOKS: Record<ChartCardLook, string> = {
  plain: "rounded-2xl border border-border bg-card",
  vivid:
    "[--look-lift:0%] dark:[--look-lift:42%] rounded-4xl border border-black/[0.06] bg-card shadow-[0_1px_2px_rgb(16_24_40/0.05),0_16px_36px_-18px_rgb(16_24_40/0.22)] dark:border-white/10 dark:shadow-[0_1px_2px_rgb(0_0_0/0.5)]",
  night:
    "[--color-foreground:#f4f4f5]! [--color-muted-foreground:#a1a1aa]! [--color-card:#0e1116]! dark rounded-4xl border border-white/10 bg-[#0e1116] shadow-[0_24px_48px_-24px_rgb(0_0_0/0.6)]",
  // The tint leaves too little room for the change badge's usual green and red, so they go a step deeper.
  ticks: cn(
    "rounded-4xl border",
    "[&_[data-slot=delta-badge]:not([data-variant=solid])[data-positive=true]]:text-emerald-800 [&_[data-slot=delta-badge]:not([data-variant=solid])[data-positive=false]]:text-rose-800",
    "dark:[&_[data-slot=delta-badge]:not([data-variant=solid])[data-positive=true]]:text-emerald-300 dark:[&_[data-slot=delta-badge]:not([data-variant=solid])[data-positive=false]]:text-rose-300",
  ),
  // The accent fills the card; text and lines inside turn white so a chart reads on it. Change
  // badges become white pills with dark green or red text, in either site theme.
  // A white card on a lavender-grey edge with navy text, or navy with bright strokes when the
  // site is dark; fills the --prism-* slots with its own colours.
  // Deep navy with neon cyan, violet and red in either site theme; `dark` keeps the cards'
  // own dark-mode text and strokes.
  spectrum: cn(
    "dark rounded-3xl border border-[var(--border)] bg-card shadow-[0_1px_2px_rgb(0_0_0/0.2),0_18px_40px_-20px_rgb(46_232_222/0.35)]",
    "[--prism-violet:#2ee8de]! [--prism-cyan:#b47bff]! [--prism-magenta:#ff6a5f]! [--prism-blue:#6f8bff]!",
    "[--card:#14142b]! [--foreground:#f2f3ff]! [--card-foreground:#f2f3ff]! [--muted-foreground:#a3a6cf]! [--border:#2a2a52]! [--muted:#1d1d3b]!",
    // The site theme resolves --color-* at the root, so the card re-points them at its own tokens.
    "[--color-card:var(--card)]! [--color-foreground:var(--foreground)]! [--color-card-foreground:var(--card-foreground)]! [--color-muted-foreground:var(--muted-foreground)]! [--color-border:var(--border)]! [--color-muted:var(--muted)]!",
  ),
  // White with pink, amber and violet fills, or deep plum when the site is dark.
  sunset: cn(
    "rounded-4xl border border-[var(--border)] bg-card shadow-[0_1px_2px_rgb(60_20_40/0.06),0_18px_40px_-22px_rgb(214_36_110/0.4)]",
    "[--prism-violet:#d6246e]! [--prism-cyan:#f59e0b]! [--prism-magenta:#7c3aed]! [--prism-blue:#ea580c]!",
    "[--card:#ffffff]! [--foreground:#3a1626]! [--card-foreground:#3a1626]! [--muted-foreground:#7a4a5c]! [--border:#f6e1e8]! [--muted:#fdf2f6]!",
    "dark:[--prism-violet:#ff6fa5]! dark:[--prism-cyan:#fbbf24]! dark:[--prism-magenta:#b794f6]! dark:[--prism-blue:#fb923c]!",
    "dark:[--card:#1e1219]! dark:[--foreground:#fbeef3]! dark:[--card-foreground:#fbeef3]! dark:[--muted-foreground:#c9a6b4]! dark:[--border:#3b2230]! dark:[--muted:#2a1822]!",
    // The site theme resolves --color-* at the root, so the card re-points them at its own tokens.
    "[--color-card:var(--card)]! [--color-foreground:var(--foreground)]! [--color-card-foreground:var(--card-foreground)]! [--color-muted-foreground:var(--muted-foreground)]! [--color-border:var(--border)]! [--color-muted:var(--muted)]!",
  ),
  // The nearest ChartPalette's colours, through the --pal-* variables ChartCard sets from it.
  palette: cn(
    "rounded-4xl border border-[var(--border)] bg-card shadow-[0_1px_2px_rgb(16_24_40/0.06),0_18px_40px_-22px_rgb(16_24_40/0.3)]",
    "[--prism-violet:var(--pal-main)]! [--prism-cyan:var(--pal-second)]! [--prism-magenta:var(--pal-alert)]! [--prism-blue:var(--pal-fourth)]!",
    "[--card:var(--pal-card)]! [--foreground:var(--pal-text)]! [--card-foreground:var(--pal-text)]! [--muted-foreground:var(--pal-mutedText)]! [--border:var(--pal-border)]! [--muted:var(--pal-muted)]!",
    "dark:[--prism-violet:var(--pal-main-dark)]! dark:[--prism-cyan:var(--pal-second-dark)]! dark:[--prism-magenta:var(--pal-alert-dark)]! dark:[--prism-blue:var(--pal-fourth-dark)]!",
    "dark:[--card:var(--pal-card-dark)]! dark:[--foreground:var(--pal-text-dark)]! dark:[--card-foreground:var(--pal-text-dark)]! dark:[--muted-foreground:var(--pal-mutedText-dark)]! dark:[--border:var(--pal-border-dark)]! dark:[--muted:var(--pal-muted-dark)]!",
    // The site theme resolves --color-* at the root, so the card re-points them at its own tokens.
    "[--color-card:var(--card)]! [--color-foreground:var(--foreground)]! [--color-card-foreground:var(--card-foreground)]! [--color-muted-foreground:var(--muted-foreground)]! [--color-border:var(--border)]! [--color-muted:var(--muted)]!",
  ),
  // White with navy text, or deep navy when the site is dark; sets the --prism-* colours.
  prism: cn(
    "rounded-4xl border border-[var(--border)] bg-card shadow-[0_1px_2px_rgb(38_42_94/0.06),0_18px_40px_-22px_rgb(106_69_232/0.45)]",
    "[--prism-violet:#6a45e8]! [--prism-cyan:#0b9cb4]! [--prism-magenta:#c4339a]! [--prism-blue:#3f63e0]!",
    "[--card:#ffffff]! [--foreground:#262a5e]! [--card-foreground:#262a5e]! [--muted-foreground:#585c8c]! [--border:#e6e2fa]! [--muted:#f4f2fe]!",
    "dark:[--prism-violet:#a990ff]! dark:[--prism-cyan:#45d5ea]! dark:[--prism-magenta:#f27fd2]! dark:[--prism-blue:#86a0ff]!",
    "dark:[--card:#15173a]! dark:[--foreground:#eef0ff]! dark:[--card-foreground:#eef0ff]! dark:[--muted-foreground:#b4b7de]! dark:[--border:#2d3066]! dark:[--muted:#1f2251]!",
    // The site theme resolves --color-* at the root, so the card re-points them at its own tokens.
    "[--color-card:var(--card)]! [--color-foreground:var(--foreground)]! [--color-card-foreground:var(--card-foreground)]! [--color-muted-foreground:var(--muted-foreground)]! [--color-border:var(--border)]! [--color-muted:var(--muted)]!",
  ),
  solid: cn(
    // Charts read the --color-* tokens, which the site sets at the root; point them at this surface.
    "[--color-foreground:#ffffff]! [--color-muted-foreground:rgb(255_255_255/0.84)]! [--color-card:transparent]!",
    "rounded-4xl border border-transparent [--foreground:#ffffff] [--card-foreground:#ffffff] [--muted-foreground:rgb(255_255_255/0.84)] [--border:rgb(255_255_255/0.22)] [--muted:rgb(255_255_255/0.14)] [--card:transparent]",
    "[&_[data-slot=delta-badge]]:h-5 [&_[data-slot=delta-badge]]:rounded-(--radius-pill) [&_[data-slot=delta-badge]]:bg-white [&_[data-slot=delta-badge]]:px-1.5 [&_[data-slot=delta-badge]]:ring-0",
    "[&_[data-slot=delta-badge][data-positive=true]]:text-emerald-800 [&_[data-slot=delta-badge][data-positive=false]]:text-rose-800 [&_[data-slot=delta-badge][data-direction=flat]]:text-neutral-700",
  ),
};

function ChartCard({
  title,
  description,
  value,
  format = "number",
  currency,
  maximumFractionDigits,
  suffix,
  animateValue = false,
  delta,
  deltaLabel,
  invertDelta = false,
  periods,
  period,
  onPeriodChange,
  action,
  footer,
  look = "plain",
  accent = "var(--color-chart-1)",
  icon,
  className,
  children,
  style,
  ...props
}: ChartCardProps) {
  const id = React.useId();
  const titleId = `${id}-title`;
  const chartId = `${id}-chart`;
  const switchable = periods && periods.length > 1;
  const sectionRef = React.useRef<HTMLElement>(null);
  // On the palette look, the nearest ChartPalette (or Prism's colours) fills the --pal-* slots.
  const contextPalette = useChartPalette();
  const palette = look === "palette" ? (contextPalette ?? chartPalettePresets[0]!) : null;
  // A surface look inside a ChartPalette takes the palette's colours; colour looks keep their own.
  const tinted = !usesPrismColors(look) ? contextPalette : null;
  const fill = tinted && look === "solid" ? "var(--prism-violet)" : accent;
  const shown = useCountedValue(value, animateValue, sectionRef);
  // The card's accent as a variable, so a look's own classes can draw with it.
  const accentVar = { "--look-accent": fill } as React.CSSProperties;
  // While counting, keep the final value's notation so the figure never flips between
  // "$304,210" and "$304K" partway through.
  const compactFrom =
    animateValue && typeof value === "number"
      ? format !== "percent" && Math.abs(value) >= DEFAULT_COMPACT_FROM
        ? 0
        : Number.POSITIVE_INFINITY
      : undefined;

  return (
    <section
      ref={sectionRef}
      data-slot="chart-card"
      aria-labelledby={titleId}
      data-look={look}
      className={cn(
        "@container/chart-card flex min-w-0 flex-col gap-4 py-5 text-card-foreground",
        LOOKS[look],
        palette?.surface === "dark" && "dark",
        tinted && (look === "night" ? PALETTE_SLOTS_DARK : PALETTE_SLOTS),
        className,
      )}
      style={
        look === "solid"
          ? {
              // Darkened so white text holds 4.5:1 even on a light accent such as cyan or amber.
              background: `linear-gradient(160deg, color-mix(in oklab, ${fill} 58%, #0b1220) 0%, color-mix(in oklab, ${fill} 42%, #0b1220) 100%)`,
              boxShadow: `0 18px 40px -22px ${fill}`,
              ...(tinted ? chartPaletteVars(tinted) : {}),
              ...style,
            }
          : look === "ticks"
          ? {
              background: `linear-gradient(180deg, color-mix(in oklab, ${accent} 13%, var(--card)) 0%, color-mix(in oklab, ${accent} 6%, var(--card)) 100%)`,
              borderColor: `color-mix(in oklab, ${accent} 30%, var(--border))`,
              ...(tinted ? chartPaletteVars(tinted) : {}),
              ...style,
            }
          : palette || tinted
          ? { ...accentVar, ...chartPaletteVars((palette ?? tinted)!), ...style }
          : { ...accentVar, ...style }
      }
      {...props}
    >
      <header className="flex flex-wrap items-start justify-between gap-x-4 gap-y-3 px-5">
        <div className="grid min-w-0 gap-1">
          <div className="flex min-w-0 items-center gap-3">
            {icon ? (
              <span
                aria-hidden="true"
                className="grid size-10 shrink-0 place-items-center rounded-2xl [&_svg]:size-5"
                style={
                  look === "plain"
                    ? { background: "var(--muted)", color: "var(--muted-foreground)" }
                    : usesPrismColors(look)
                      ? { background: `linear-gradient(135deg, ${PRISM.cyan}, ${PRISM.violet})`, color: "#ffffff" }
                    : look === "ticks"
                      ? { background: "var(--card)", color: `color-mix(in oklab, ${accent} 60%, var(--foreground))`, boxShadow: "0 1px 2px rgb(16 24 40 / 0.06)" }
                      : look === "solid"
                        ? { background: "rgb(255 255 255 / 0.16)", color: "#ffffff" }
                        : { background: `color-mix(in oklab, ${accent} 16%, var(--card))`, color: `color-mix(in oklab, ${accent} 60%, var(--foreground))` }
                }
              >
                {icon}
              </span>
            ) : null}
            <Heading
              level={3}
              id={titleId}
              className={cn(
                "text-[13px] leading-5 font-medium text-muted-foreground",
                // Vivid sets the title in the accent's ink. No dot before it: the icon tile marks the card.
                look === "vivid" && "font-semibold",
              )}
              style={look === "vivid" ? { color: `color-mix(in oklab, ${accent} 50%, var(--color-foreground))` } : undefined}
            >
              {title}
            </Heading>
          </div>
          {value !== undefined ? (
            <p className="flex flex-wrap items-center gap-x-2 gap-y-1">
              <span
                className={cn(
                  "leading-8 font-semibold tracking-[-0.035em] tabular-nums",
                  look === "plain" ? "text-[1.75rem]" : "text-[2rem] leading-9",
                )}
              >
                <MetricValue
                  value={shown!}
                  compactFrom={compactFrom}
                  format={format}
                  currency={currency}
                  maximumFractionDigits={maximumFractionDigits}
                />
                {suffix ? (
                  <span className="ms-1 text-base font-medium tracking-normal text-muted-foreground">
                    {suffix}
                  </span>
                ) : null}
              </span>
              {delta !== undefined ? (
                <DeltaBadge delta={delta} invert={invertDelta} variant="soft" />
              ) : null}
              {deltaLabel ? (
                <span className="text-xs text-muted-foreground">
                  {deltaLabel}
                </span>
              ) : null}
            </p>
          ) : null}
          {description ? (
            <p className="text-xs text-muted-foreground">{description}</p>
          ) : null}
        </div>
        {switchable || action ? (
          <div className="flex shrink-0 items-center gap-2">
            {switchable ? (
              <PeriodTabs
                aria-label={`${title} period`}
                options={periods}
                value={period}
                onValueChange={(next) => onPeriodChange?.(next)}
                controls={chartId}
                animated
              />
            ) : null}
            {action}
          </div>
        ) : null}
      </header>
      <div id={chartId} className="min-w-0 px-5">
        {children}
      </div>
      {footer ? (
        <footer className="flex min-w-0 flex-wrap items-center gap-x-4 gap-y-2 border-t border-border/60 px-5 pt-4 text-xs text-muted-foreground">
          {footer}
        </footer>
      ) : null}
    </section>
  );
}

export { ChartCard };

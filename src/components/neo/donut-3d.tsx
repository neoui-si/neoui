"use client";

import * as React from "react";

import { cn } from "@/lib/utils";
import { ChartEmpty } from "./chart-empty";
import { lookVariant, useLookColors, type ChartCardLook } from "./chart-card";
import { formatNumber } from "./metric-format";

/**
 * neo/ui: a tilted donut with real thickness, drawn in SVG. Drag it or use the arrow keys to turn
 * it; the slice that comes round to the front lifts out of the ring and is read out under it.
 */
export interface Donut3DSlice {
  /** Unique key, used for the value. Defaults to the label. */
  id?: string;
  label: string;
  value: number;
  /** Any CSS colour. Defaults to the card look's series. */
  color?: string;
}

export interface Donut3DProps
  extends Omit<React.ComponentProps<"div">, "defaultValue" | "onChange" | "children"> {
  data: Donut3DSlice[];
  /** The id of the slice at the front. Controlled. */
  value?: string;
  /** The slice at the front at first. Defaults to the first slice. */
  defaultValue?: string;
  /** Called when a new slice settles at the front, after a drag, a key or a click. */
  onValueChange?: (id: string, slice: Donut3DSlice) => void;
  /** Formats values in the readout, tooltip and table. Defaults to compact numbers. */
  valueFormatter?: (value: number) => string;
  /** How flat the ring lies, as the height of its ellipse over its width, 0.25 to 0.85. Defaults to 0.5. */
  tilt?: number;
  /** Wall height as a share of the radius. Defaults to 0.16. */
  depth?: number;
  /** Hole size as a share of the radius. Defaults to 0.56. */
  innerRadius?: number;
  /** How far the front slice lifts, in px. Defaults to 14. */
  pop?: number;
  /** Text under the total in the hole. Leave out with `showTotal={false}` to keep the hole empty. */
  totalLabel?: string;
  showTotal?: boolean;
  showLegend?: boolean;
  /** Shows the chart but stops it turning. */
  disabled?: boolean;
  /** Adds a hidden input with the front slice's id, for forms. */
  name?: string;
  /** Shown when there is nothing to draw. */
  empty?: React.ReactNode;
  /** The card look to follow. Defaults to vivid. */
  look?: ChartCardLook;
  /** Any CSS colour. Defaults to the first chart colour. */
  accent?: string;
}

const REDUCED = "(prefers-reduced-motion: reduce)";
function subscribeMotion(onChange: () => void) {
  const query = window.matchMedia(REDUCED);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}
const motionSnapshot = () => window.matchMedia(REDUCED).matches;
const motionServerSnapshot = () => true;
const easeOut = (t: number) => 1 - (1 - t) ** 3;
/** A small overshoot, so the ring settles like a dial rather than stopping dead. */
const settle = (t: number) => 1 + 2.1 * (t - 1) ** 3 + 1.1 * (t - 1) ** 2;

/**
 * Linear progress from 0 to 1 over `total` ms, started the first time the node is on screen. The
 * finished chart shows until then, so a hidden page or a full-page capture never rests on nothing.
 */
function useEntrance(ref: React.RefObject<Element | null>, total: number) {
  const reduced = React.useSyncExternalStore(subscribeMotion, motionSnapshot, motionServerSnapshot);
  const [t, setT] = React.useState(1);
  const [started, setStarted] = React.useState(false);
  const length = React.useRef(total);
  length.current = total;
  React.useLayoutEffect(() => {
    if (reduced || started) return;
    const node = ref.current;
    if (!node) return;
    const begin = () => {
      setT(0);
      setStarted(true);
    };
    const box = node.getBoundingClientRect();
    if (document.visibilityState === "visible" && box.bottom > 0 && box.top < window.innerHeight) {
      begin();
      return;
    }
    if (typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver((entries) => {
      if (entries.some((entry) => entry.isIntersecting)) {
        observer.disconnect();
        begin();
      }
    });
    observer.observe(node);
    return () => observer.disconnect();
  }, [reduced, started, ref]);
  React.useEffect(() => {
    if (!started || reduced) return;
    const start = performance.now();
    let frame = 0;
    const step = (now: number) => {
      const next = Math.min(1, (now - start) / length.current);
      setT(next);
      if (next < 1) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    const fallback = window.setTimeout(() => setT(1), length.current + 600);
    return () => {
      cancelAnimationFrame(frame);
      window.clearTimeout(fallback);
    };
  }, [started, reduced]);
  return { t: reduced ? 1 : t, reduced };
}

function useWidth(ref: React.RefObject<HTMLElement | null>, fallback: number) {
  const [width, setWidth] = React.useState(fallback);
  React.useLayoutEffect(() => {
    const node = ref.current;
    if (!node) return;
    const read = () => {
      if (node.clientWidth > 0) setWidth(node.clientWidth);
    };
    read();
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(read);
    observer.observe(node);
    return () => observer.disconnect();
  }, [ref]);
  return width;
}

const rad = (deg: number) => (deg * Math.PI) / 180;
const n2 = (v: number) => Math.round(v * 100) / 100;
/** Folds an angle into (-180, 180]. */
const fold = (deg: number) => ((((deg + 180) % 360) + 360) % 360) - 180;

/**
 * The ring's projection. Screen angles run clockwise from 3 o'clock, so 90 is the front. `drop`
 * moves a point down the wall; cx and cy already carry a lifted slice's offset.
 */
interface Geo {
  cx: number;
  cy: number;
  k: number;
  ro: number;
  ri: number;
  d: number;
}
function proj(g: Geo, r: number, phi: number, drop = 0): [number, number] {
  return [g.cx + r * Math.cos(rad(phi)), g.cy + r * g.k * Math.sin(rad(phi)) + drop];
}
function pt(p: [number, number]) {
  return `${n2(p[0])} ${n2(p[1])}`;
}
/** An elliptical arc from the current point at `a` to `b`, in short pieces so no flag ever flips. */
function earc(g: Geo, r: number, a: number, b: number, drop = 0) {
  const steps = Math.max(1, Math.ceil(Math.abs(b - a) / 90));
  let out = "";
  for (let s = 1; s <= steps; s++) {
    out += ` A ${n2(r)} ${n2(r * g.k)} 0 0 ${b > a ? 1 : 0} ${pt(proj(g, r, a + ((b - a) * s) / steps, drop))}`;
  }
  return out;
}
const top = (g: Geo, a: number, b: number) =>
  `M ${pt(proj(g, g.ro, a))}${earc(g, g.ro, a, b)} L ${pt(proj(g, g.ri, b))}${earc(g, g.ri, b, a)} Z`;
const wall = (g: Geo, r: number, a: number, b: number) =>
  `M ${pt(proj(g, r, a))}${earc(g, r, a, b)} L ${pt(proj(g, r, b, g.d))}${earc(g, r, b, a, g.d)} Z`;
const cut = (g: Geo, phi: number) =>
  `M ${pt(proj(g, g.ri, phi))} L ${pt(proj(g, g.ro, phi))} L ${pt(proj(g, g.ro, phi, g.d))} L ${pt(proj(g, g.ri, phi, g.d))} Z`;
/** The parts of [a, b] that fall in [lo, hi] on any turn. */
function within(a: number, b: number, lo: number, hi: number) {
  const out: [number, number][] = [];
  for (let n = Math.floor((a - hi) / 360); n <= Math.ceil((b - lo) / 360); n++) {
    const s = Math.max(a, lo + 360 * n);
    const e = Math.min(b, hi + 360 * n);
    if (e - s > 0.05) out.push([s, e]);
  }
  return out;
}

function slicePalette(series: string[], look: ChartCardLook, count: number) {
  const base = look === "plain" || look === "solid" ? series.slice(0, 5) : series.slice(0, 4);
  const soften = (c: string) => (look === "solid" ? c : `color-mix(in oklab, ${c} 88%, white)`);
  return Array.from({ length: count }, (_, i) =>
    soften(
      i < base.length
        ? base[i]!
        : `color-mix(in oklab, ${base[i % base.length]} 58%, ${base[(i + 1) % base.length]})`,
    ),
  );
}

const percent = new Intl.NumberFormat("en", { style: "percent", maximumFractionDigits: 1 });

function Donut3D({
  data,
  value,
  defaultValue,
  onValueChange,
  valueFormatter = (amount) => formatNumber(amount, { format: "compact" }),
  tilt = 0.5,
  depth = 0.16,
  innerRadius = 0.56,
  pop = 14,
  totalLabel = "Total",
  showTotal = true,
  showLegend = true,
  disabled = false,
  name,
  empty,
  look = "vivid",
  accent = "var(--color-chart-1)",
  className,
  style,
  "aria-label": ariaLabel,
  ...props
}: Donut3DProps) {
  const colors = useLookColors(look, accent);
  const ticks = lookVariant(look) === "ticks";
  const frame = React.useRef<HTMLDivElement>(null);
  const width = useWidth(frame, 420);
  const { t, reduced } = useEntrance(frame, 600);
  const grow = easeOut(t);

  const total = data.reduce((sum, slice) => sum + Math.max(0, slice.value), 0);
  const fills = slicePalette(colors.series, look, data.length);
  let cursor = 0;
  const slices = data.map((slice, index) => {
    const share = total > 0 ? Math.max(0, slice.value) / total : 0;
    const from = cursor;
    cursor += share * 360;
    return { slice, index, key: slice.id ?? slice.label, share, from, to: cursor, fill: slice.color ?? fills[index]! };
  });
  const count = slices.length;
  const indexOf = (id: string | undefined) => {
    const found = slices.findIndex((entry) => entry.key === id);
    return found < 0 ? 0 : found;
  };

  const [inner, setInner] = React.useState(() => defaultValue ?? slices[0]?.key);
  const selectedKey = value !== undefined ? value : inner;
  const selectedIndex = indexOf(selectedKey);
  /** The rotation that brings slice i to the front. */
  const rotationFor = (i: number) => {
    const entry = slices[i];
    return entry ? 90 - (entry.from + entry.to) / 2 : 90;
  };

  const [rotation, setRotationState] = React.useState(() => rotationFor(selectedIndex));
  const rotationRef = React.useRef(rotation);
  const setRotation = (next: number) => {
    rotationRef.current = next;
    setRotationState(next);
  };
  const animation = React.useRef(0);
  React.useEffect(() => () => cancelAnimationFrame(animation.current), []);

  const turnTo = (i: number) => {
    cancelAnimationFrame(animation.current);
    const from = rotationRef.current;
    const target = from + fold(rotationFor(i) - from);
    if (reduced || Math.abs(target - from) < 0.1) {
      setRotation(target);
      return;
    }
    const duration = Math.min(420, 220 + Math.abs(target - from) * 0.8);
    const start = performance.now();
    const step = (now: number) => {
      const progress = Math.min(1, (now - start) / duration);
      setRotation(from + (target - from) * settle(progress));
      if (progress < 1) animation.current = requestAnimationFrame(step);
    };
    animation.current = requestAnimationFrame(step);
  };

  // A controlled value that changes from outside turns the ring to it.
  const turnRef = React.useRef(turnTo);
  turnRef.current = turnTo;
  React.useEffect(() => {
    turnRef.current(selectedIndex);
  }, [selectedIndex, count]);

  const pick = (i: number) => {
    const entry = slices[(i + count) % count];
    if (!entry || disabled) return;
    if (entry.key !== selectedKey) {
      if (value === undefined) setInner(entry.key);
      onValueChange?.(entry.key, entry.slice);
    }
    turnTo(entry.index);
  };

  /** The slice under the front of the ring at a rotation. */
  const frontAt = (rot: number) => {
    const at = (((90 - rot) % 360) + 360) % 360;
    const found = slices.findIndex((entry) => at >= entry.from && at < entry.to);
    return found < 0 ? 0 : found;
  };
  const front = frontAt(rotation);

  const [hovered, setHovered] = React.useState<number | null>(null);
  const drag = React.useRef<{ x: number; rotation: number; moved: boolean; index: number | null } | null>(null);
  const [dragging, setDragging] = React.useState(false);

  if (!count || total <= 0) {
    return <>{empty ?? <ChartEmpty className={className} description="The donut has no data to show." />}</>;
  }

  // Geometry, sized from the measured width so text stays at its real size on a phone.
  const k = Math.min(0.85, Math.max(0.25, tilt));
  const ro = Math.max(76, Math.min(190, (Math.min(width, 460) - 28) / 2));
  const ri = ro * Math.min(0.8, Math.max(0.3, innerRadius));
  const wallHeight = ro * Math.max(0.05, depth);
  const d = wallHeight * grow;
  const topPad = pop + 8;
  const cx = width / 2;
  const cy = topPad + ro * k;
  const height = cy + ro * k + wallHeight + 24;
  const base: Geo = { cx, cy, k, ro, ri, d };

  const halo = look === "solid" ? `color-mix(in oklab, ${colors.accent} 50%, #0b1220)` : "var(--color-card)";
  const shade = (c: string, p: number) =>
    ticks ? `color-mix(in oklab, ${c} ${Math.round(p * 0.5)}%, var(--color-card))` : `color-mix(in oklab, ${c} ${p}%, #1e293b)`;
  const topFill = (c: string) => (ticks ? `color-mix(in oklab, ${c} 18%, var(--color-card))` : c);

  const drawn = slices.map((entry) => {
    const a = entry.from * grow + rotation;
    const b = entry.to * grow + rotation;
    const mid = (a + b) / 2;
    let lift = 0;
    if (entry.index === front && count > 1) {
      const half = (b - a) / 2;
      const f = half > 0 ? Math.max(0, Math.min(1, 1 - Math.abs(fold(mid - 90)) / half)) : 0;
      lift = f * f * (3 - 2 * f) * grow;
    } else if (count === 1) {
      lift = grow;
    }
    const out = lift * pop * 0.45;
    const g: Geo = {
      ...base,
      cx: cx + Math.cos(rad(mid)) * out,
      cy: cy + Math.sin(rad(mid)) * k * out - lift * pop,
    };
    return { ...entry, a, b, mid, lift, g };
  });

  const strokeProps = { stroke: halo, strokeWidth: 1, strokeLinejoin: "round" as const };
  const hit = (index: number) => ({
    "data-index": index,
    onPointerEnter: () => {
      if (!drag.current) setHovered(index);
    },
  });

  const tickLines = (entry: (typeof drawn)[number]) => {
    const lines: string[] = [];
    const span = entry.b - entry.a;
    const steps = Math.max(1, Math.round(span / 4.5));
    for (let s = 0; s < steps; s++) {
      const phi = entry.a + (span * (s + 0.5)) / steps;
      lines.push(`M ${pt(proj(entry.g, ri + 2, phi))} L ${pt(proj(entry.g, ro - 2, phi))}`);
    }
    return lines.join(" ");
  };

  const lifted = drawn[front]!;
  const rest = drawn.filter((entry) => entry.index !== front);
  // Faces left open by the lifted slice: the neighbours' cut ends facing the viewer.
  const gapFaces: { key: string; d: string; fill: string; index: number }[] = [];
  if (count > 1 && lifted.lift > 0.01) {
    const before = drawn[(front - 1 + count) % count]!;
    const after = drawn[(front + 1) % count]!;
    if (Math.cos(rad(before.b)) > 0) gapFaces.push({ key: `${before.key}-end`, d: cut(before.g, before.b), fill: shade(before.fill, 80), index: before.index });
    if (Math.cos(rad(after.a)) < 0) gapFaces.push({ key: `${after.key}-start`, d: cut(after.g, after.a), fill: shade(after.fill, 80), index: after.index });
  }

  const sliceBody = (entry: (typeof drawn)[number], withCuts: boolean) => (
    <>
      {withCuts && Math.cos(rad(entry.a)) < 0 ? <path d={cut(entry.g, entry.a)} fill={shade(entry.fill, 80)} {...strokeProps} {...hit(entry.index)} /> : null}
      {withCuts && Math.cos(rad(entry.b)) > 0 ? <path d={cut(entry.g, entry.b)} fill={shade(entry.fill, 80)} {...strokeProps} {...hit(entry.index)} /> : null}
      {within(entry.a, entry.b, 0, 180).map(([s, e]) => (
        <path key={`w${s}`} d={wall(entry.g, ro, s, e)} fill={shade(entry.fill, 86)} {...strokeProps} {...hit(entry.index)} />
      ))}
      <path d={top(entry.g, entry.a, entry.b)} fill={topFill(entry.fill)} {...strokeProps} {...hit(entry.index)} />
      {ticks ? <path d={tickLines(entry)} fill="none" stroke={entry.fill} strokeWidth={1.6} pointerEvents="none" /> : null}
    </>
  );

  const frontEntry = slices[front]!;
  const tip = hovered != null && hovered !== front && !dragging ? drawn[hovered] : undefined;
  const tipAt = tip ? proj(tip.g, (ro + ri) / 2, tip.mid) : null;
  const holeRoom = ri * k * 2 - d;
  const totalSize = Math.round(Math.max(12, Math.min(18, ri * 0.2)));
  const leaderTop = proj(lifted.g, ro, 90, d)[1];
  const titleText = ariaLabel ?? "3D donut chart";

  const onKeyDown = (event: React.KeyboardEvent<SVGSVGElement>) => {
    if (disabled) return;
    const keys: Record<string, number> = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 };
    if (event.key in keys) {
      event.preventDefault();
      pick(selectedIndex + keys[event.key]!);
    } else if (event.key === "Home") {
      event.preventDefault();
      pick(0);
    } else if (event.key === "End") {
      event.preventDefault();
      pick(count - 1);
    }
  };

  const endDrag = () => {
    const state = drag.current;
    drag.current = null;
    setDragging(false);
    if (!state) return;
    if (!state.moved && state.index != null) pick(state.index);
    else pick(frontAt(rotationRef.current));
  };

  return (
    <div
      data-slot="donut-3d"
      data-disabled={disabled || undefined}
      className={cn("grid min-w-0 gap-3 tabular-nums", className)}
      style={style}
      {...props}
    >
      <style href="neo-donut-3d" precedence="default">
        {`@keyframes donut-3d-read{from{opacity:0;transform:translateY(4px)}}`}
      </style>
      <div ref={frame} className="relative w-full">
        <svg
          role="slider"
          tabIndex={disabled ? -1 : 0}
          aria-label={`${titleText}. Use the arrow keys or drag to turn the ring.`}
          aria-orientation="horizontal"
          aria-valuemin={1}
          aria-valuemax={count}
          aria-valuenow={selectedIndex + 1}
          aria-valuetext={`${slices[selectedIndex]!.slice.label}, ${valueFormatter(slices[selectedIndex]!.slice.value)}, ${percent.format(slices[selectedIndex]!.share)}. Slice ${selectedIndex + 1} of ${count}.`}
          aria-disabled={disabled || undefined}
          viewBox={`0 0 ${n2(width)} ${n2(height)}`}
          width="100%"
          height={n2(height)}
          className={cn(
            "block overflow-visible rounded-2xl outline-none select-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-solid focus-visible:outline-[color:var(--color-foreground)]",
            disabled ? "cursor-default" : dragging ? "cursor-grabbing" : "cursor-grab",
          )}
          style={{ touchAction: "pan-y" }}
          onKeyDown={onKeyDown}
          onPointerDown={(event) => {
            if (disabled || event.button !== 0) return;
            cancelAnimationFrame(animation.current);
            const target = (event.target as Element).closest("[data-index]");
            drag.current = {
              x: event.clientX,
              rotation: rotationRef.current,
              moved: false,
              index: target ? Number(target.getAttribute("data-index")) : null,
            };
            event.currentTarget.setPointerCapture(event.pointerId);
          }}
          onPointerMove={(event) => {
            const state = drag.current;
            if (!state) return;
            const dx = event.clientX - state.x;
            if (!state.moved && Math.abs(dx) > 4) {
              state.moved = true;
              setDragging(true);
              setHovered(null);
            }
            // Dragging right carries the front of the ring to the right.
            if (state.moved) setRotation(state.rotation - dx * 0.6);
          }}
          onPointerUp={endDrag}
          onPointerCancel={endDrag}
          onPointerLeave={() => setHovered(null)}
        >
          <ellipse
            cx={n2(cx)}
            cy={n2(cy + d + 4)}
            rx={n2(ro * 1.02)}
            ry={n2(ro * k * 1.02)}
            fill="color-mix(in oklab, var(--color-foreground) 6%, transparent)"
          />
          {/* Back to front: the far inside wall, the ring's near walls, its top, then the lifted slice. */}
          {drawn.map((entry) =>
            within(entry.a, entry.b, 180, 360).map(([s, e]) => (
              <path key={`${entry.key}-in${s}`} d={wall(entry.g, ri, s, e)} fill={shade(entry.fill, 74)} {...strokeProps} {...hit(entry.index)} />
            )),
          )}
          {rest.map((entry) => (
            <g key={entry.key} data-slot="donut-3d-slice" data-state="idle">
              {sliceBody(entry, false)}
            </g>
          ))}
          {gapFaces.map((face) => (
            <path key={face.key} d={face.d} fill={face.fill} {...strokeProps} {...hit(face.index)} />
          ))}
          <g key={lifted.key} data-slot="donut-3d-slice" data-state="front">
            {sliceBody(lifted, true)}
          </g>
          {showTotal && holeRoom > 34 ? (
            <text x={n2(cx)} textAnchor="middle" aria-hidden="true" data-slot="donut-3d-total" pointerEvents="none">
              <tspan x={n2(cx)} y={n2(cy + d / 2 + 2)} className="fill-foreground font-semibold tracking-[-0.02em]" style={{ fontSize: totalSize }}>
                {valueFormatter(total)}
              </tspan>
              <tspan x={n2(cx)} y={n2(cy + d / 2 + 2 + totalSize * 0.95)} className="fill-muted-foreground" style={{ fontSize: 10.5 }}>
                {totalLabel}
              </tspan>
            </text>
          ) : null}
          <line
            aria-hidden="true"
            x1={n2(cx)}
            x2={n2(cx)}
            y1={n2(leaderTop + 4)}
            y2={n2(height)}
            stroke="color-mix(in oklab, var(--color-muted-foreground) 70%, transparent)"
            strokeWidth={1}
            strokeDasharray="2 3"
          />
        </svg>

        {tip && tipAt ? (
          <div
            data-slot="donut-3d-tooltip"
            aria-hidden="true"
            className="pointer-events-none absolute z-10 min-w-36 rounded-xl border border-border/70 bg-[var(--color-popover)] [--foreground:var(--color-popover-foreground)] [--muted-foreground:color-mix(in_oklab,var(--color-popover-foreground)_72%,transparent)] [--color-foreground:var(--color-popover-foreground)] [--color-muted-foreground:color-mix(in_oklab,var(--color-popover-foreground)_72%,transparent)] px-3 py-2 text-xs text-[var(--color-popover-foreground)] shadow-xl"
            style={{ left: tipAt[0], top: tipAt[1], transform: "translate(-50%, calc(-100% - 10px))" }}
          >
            <div className="flex items-center gap-2">
              <span className="size-2 shrink-0 rounded-[2px]" style={{ background: tip.fill }} />
              <span className="font-medium">{tip.slice.label}</span>
              <span className="ml-auto pl-3 font-semibold">{valueFormatter(tip.slice.value)}</span>
            </div>
            <div className="mt-0.5 pl-4" style={{ color: "color-mix(in oklab, var(--color-popover-foreground) 72%, var(--color-popover))" }}>
              {percent.format(tip.share)} · click to bring to the front
            </div>
          </div>
        ) : null}
      </div>

      <div
        key={frontEntry.key}
        data-slot="donut-3d-readout"
        aria-hidden="true"
        className="-mt-1 grid justify-items-center gap-0.5 text-center"
        style={reduced ? undefined : { animation: "donut-3d-read 200ms cubic-bezier(0.22,1,0.36,1)" }}
      >
        <span className="flex items-center gap-1.5 text-xs leading-4 text-muted-foreground">
          <span className="size-2 rounded-[2px]" style={{ background: frontEntry.fill }} />
          {frontEntry.slice.label}
        </span>
        <span className="text-xl leading-7 font-semibold tracking-[-0.02em] text-foreground">
          {valueFormatter(frontEntry.slice.value)}
          <span className="ms-2 text-sm font-medium tracking-normal text-muted-foreground">{percent.format(frontEntry.share)}</span>
        </span>
      </div>

      {showLegend ? (
        <ul data-slot="donut-3d-legend" aria-hidden="true" className="m-0 flex list-none flex-wrap justify-center gap-1 p-0 text-xs">
          {slices.map((entry) => {
            const isFront = entry.index === selectedIndex;
            return (
              <li
                key={entry.key}
                data-state={isFront ? "front" : "idle"}
                className={cn(
                  "flex min-h-8 items-center gap-2 rounded-(--radius-pill) px-2.5 transition-colors duration-150 motion-reduce:transition-none",
                  disabled ? "cursor-default" : "cursor-pointer",
                  isFront ? "bg-[color-mix(in_oklab,var(--color-foreground)_9%,transparent)]" : "hover:bg-[color-mix(in_oklab,var(--color-foreground)_5%,transparent)]",
                )}
                onClick={() => pick(entry.index)}
              >
                <span className="size-2 shrink-0 rounded-[2px]" style={{ background: entry.fill }} />
                <span className={cn("text-muted-foreground", isFront && "font-medium text-foreground")}>{entry.slice.label}</span>
                <span className="font-medium text-foreground">{percent.format(entry.share)}</span>
              </li>
            );
          })}
        </ul>
      ) : null}

      {name ? <input type="hidden" name={name} value={selectedKey ?? ""} /> : null}

      <div className="sr-only">
        <table>
          <caption>{titleText}</caption>
          <thead>
            <tr>
              <th scope="col">Slice</th>
              <th scope="col">Value</th>
              <th scope="col">Share</th>
            </tr>
          </thead>
          <tbody>
            {slices.map((entry) => (
              <tr key={entry.key}>
                <th scope="row">{entry.slice.label}</th>
                <td>{valueFormatter(entry.slice.value)}</td>
                <td>{percent.format(entry.share)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export { Donut3D };

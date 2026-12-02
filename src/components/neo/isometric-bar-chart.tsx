"use client";

import * as React from "react";
import { IconRotate, IconRotateClockwise } from "@tabler/icons-react";

import { cn } from "@/lib/utils";
import { ChartEmpty } from "./chart-empty";
import { PRISM, useLookColors, useSlotColors, type ChartCardLook } from "./chart-card";

/**
 * neo/ui: a bar chart drawn as isometric blocks standing on a tiled floor. The floor turns in
 * quarter steps from the buttons, or freely by dragging sideways, and the blocks re-sort by depth
 * as it turns so the nearer ones always cover the ones behind.
 */
export interface IsometricBarChartDatum {
  id?: string;
  label: string;
  value: number;
  /** Any CSS colour. Overrides the look's colour for this block. */
  color?: string;
}

export interface IsometricBarChartProps
  extends Omit<React.ComponentProps<"div">, "onSelect" | "children" | "defaultValue"> {
  data: IsometricBarChartDatum[];
  /** The value of the tallest possible block. Defaults to the largest value. */
  max?: number;
  /** Blocks per floor row. Defaults to one row for up to four blocks, else a near-square grid. */
  columns?: number;
  /** Chart height in pixels. Defaults to 300. */
  height?: number;
  /** Formats values on the lids, the tooltip, the key and the table. Defaults to compact numbers. */
  valueFormatter?: (value: number) => string;
  /** Print each value above its lid. Defaults to true. */
  showValues?: boolean;
  /** List the blocks under the floor. Defaults to true. */
  showKey?: boolean;
  /** The view angle in degrees, controlled. 45 is the classic corner-on view. */
  angle?: number;
  /** The view angle at first, uncontrolled. Defaults to 45. */
  defaultAngle?: number;
  /** Called with the new angle when a turn finishes. */
  onAngleChange?: (angle: number) => void;
  /** Show the turn buttons and allow dragging to turn. Defaults to true. */
  rotatable?: boolean;
  /** The selected block, controlled. `null` for none. */
  selected?: number | null;
  /** The selected block at first, uncontrolled. */
  defaultSelected?: number | null;
  onSelectedChange?: (index: number | null) => void;
  /** Called when a block is clicked or activated with Enter or Space. */
  onSelect?: (datum: IsometricBarChartDatum, index: number) => void;
  /** Raise the blocks on mount and ease them to new values. Defaults to true. */
  animate?: boolean;
  /** Show a bare floor that pulses while data loads. */
  loading?: boolean;
  /** Shown in place of the chart when `data` is empty. */
  empty?: React.ReactNode;
  /** The card look to follow. Defaults to vivid. */
  look?: ChartCardLook;
  /** Any CSS colour. Defaults to the first chart colour. */
  accent?: string;
}

const REDUCED_QUERY = "(prefers-reduced-motion: reduce)";
function subscribeReduced(callback: () => void) {
  const query = window.matchMedia(REDUCED_QUERY);
  query.addEventListener("change", callback);
  return () => query.removeEventListener("change", callback);
}
function useReducedMotion() {
  return React.useSyncExternalStore(subscribeReduced, () => window.matchMedia(REDUCED_QUERY).matches, () => false);
}

function useWidth(fallback = 560) {
  const ref = React.useRef<HTMLDivElement>(null);
  const [width, setWidth] = React.useState(fallback);
  React.useLayoutEffect(() => {
    const node = ref.current;
    if (!node) return;
    if (node.clientWidth) setWidth(node.clientWidth);
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(([entry]) => {
      if (entry && entry.contentRect.width > 0) setWidth(entry.contentRect.width);
    });
    observer.observe(node);
    return () => observer.disconnect();
  }, []);
  return [ref, width] as const;
}

/** Values eased toward `targets` one after another, from zero on mount. With `enabled` off they jump. */
function useTweenedList(targets: number[], enabled: boolean, duration = 520, stagger = 60) {
  const startLow = enabled && typeof document !== "undefined" && document.visibilityState === "visible";
  const [shown, setShown] = React.useState<number[]>(() => (startLow ? targets.map(() => 0) : targets));
  const current = React.useRef(shown);
  const key = targets.join("|");
  React.useEffect(() => {
    const goal = key ? key.split("|").map(Number) : [];
    if (!enabled) {
      current.current = goal;
      setShown(goal);
      return;
    }
    const from = goal.map((_, i) => current.current[i] ?? 0);
    const start = performance.now();
    let frame = 0;
    const step = (now: number) => {
      let done = true;
      const next = goal.map((to, i) => {
        const p = Math.min(1, Math.max(0, (now - start - i * stagger) / duration));
        if (p < 1) done = false;
        return from[i]! + (to - from[i]!) * (1 - (1 - p) ** 3);
      });
      current.current = next;
      setShown(next);
      if (!done) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [key, enabled, duration, stagger]);
  return shown;
}

const compact = new Intl.NumberFormat("en", { notation: "compact", maximumFractionDigits: 1 });
const defaultFormat = (value: number) => compact.format(value);
const clean = (value: number) => (Number.isFinite(value) && value > 0 ? value : 0);
const TURN_MS = 320;
const HALF = 0.31; // half a block's footprint, in floor tiles
/** Side faces as corner pairs (into the footprint corner list) with their outward normals. */
const SIDES: { from: number; to: number; nx: number; ny: number }[] = [
  { from: 0, to: 1, nx: 0, ny: -1 },
  { from: 1, to: 2, nx: 1, ny: 0 },
  { from: 2, to: 3, nx: 0, ny: 1 },
  { from: 3, to: 0, nx: -1, ny: 0 },
];
const CORNERS: [number, number][] = [
  [-HALF, -HALF],
  [HALF, -HALF],
  [HALF, HALF],
  [-HALF, HALF],
];
const normalise = (degrees: number) => ((Math.round(degrees) % 360) + 360) % 360;

function IsometricBarChart({
  data,
  max,
  columns: columnsProp,
  height = 300,
  valueFormatter = defaultFormat,
  showValues = true,
  showKey = true,
  angle: angleProp,
  defaultAngle = 45,
  onAngleChange,
  rotatable = true,
  selected: selectedProp,
  defaultSelected = null,
  onSelectedChange,
  onSelect,
  animate = true,
  loading = false,
  empty,
  look = "vivid",
  accent = "var(--color-chart-1)",
  className,
  style,
  "aria-label": ariaLabel = "Isometric bar chart",
  ...props
}: IsometricBarChartProps) {
  const colors = useLookColors(look, accent);
  const slots = useSlotColors(look);
  const reduced = useReducedMotion();
  const motion = animate && !reduced;
  const [plotRef, width] = useWidth();

  const [innerSelected, setInnerSelected] = React.useState<number | null>(defaultSelected);
  const selected = selectedProp !== undefined ? selectedProp : innerSelected;
  const [hovered, setHovered] = React.useState<number | null>(null);
  const [focused, setFocused] = React.useState<number | null>(null);
  const cursor = React.useRef(0);

  // The angle on screen. Turns ease to their goal; a drag moves it directly.
  const [view, setView] = React.useState(angleProp ?? defaultAngle);
  const viewRef = React.useRef(view);
  const turnFrame = React.useRef(0);
  const turnTo = React.useCallback(
    (goal: number, done?: () => void) => {
      cancelAnimationFrame(turnFrame.current);
      const from = viewRef.current;
      if (reduced || Math.abs(goal - from) < 0.01) {
        viewRef.current = goal;
        setView(goal);
        done?.();
        return;
      }
      const start = performance.now();
      const step = (now: number) => {
        const p = Math.min(1, (now - start) / TURN_MS);
        const next = from + (goal - from) * (1 - (1 - p) ** 3);
        viewRef.current = next;
        setView(next);
        if (p < 1) turnFrame.current = requestAnimationFrame(step);
        else done?.();
      };
      turnFrame.current = requestAnimationFrame(step);
    },
    [reduced],
  );
  React.useEffect(() => () => cancelAnimationFrame(turnFrame.current), []);
  React.useEffect(() => {
    if (angleProp !== undefined && Math.abs(angleProp - viewRef.current) > 0.01) turnTo(angleProp);
  }, [angleProp, turnTo]);
  const [announcement, setAnnouncement] = React.useState("");
  const turn = (direction: 1 | -1) => {
    // Quarter turns land on the corner-on views: 45, 135, 225 and 315 degrees.
    const goal = Math.round((viewRef.current - 45) / 90) * 90 + 45 + direction * 90;
    setAnnouncement(`Turned ${direction > 0 ? "right" : "left"} to ${normalise(goal)} degrees`);
    if (angleProp !== undefined) onAngleChange?.(goal);
    else turnTo(goal, () => onAngleChange?.(goal));
  };
  const drag = React.useRef<{ x: number; angle: number; moved: boolean } | null>(null);

  const count = data.length;
  const top = max && max > 0 ? max : Math.max(1, ...data.map((d) => clean(d.value)));
  const shares = loading ? data.map(() => 0) : data.map((d) => Math.min(1, clean(d.value) / top));
  const shown = useTweenedList(shares, motion, 560, Math.min(70, 380 / Math.max(1, count)));

  if (count === 0 && !loading) {
    return empty ?? <ChartEmpty className={className} description="Isometric bar chart has no data to show." />;
  }

  const setSelected = (index: number | null) => {
    if (selectedProp === undefined) setInnerSelected(index);
    onSelectedChange?.(index);
  };
  const activate = (index: number) => {
    const datum = data[index];
    if (!datum) return;
    setSelected(selected === index ? null : index);
    onSelect?.(datum, index);
  };

  // Floor layout: blocks in rows of `cols`, centred on the middle of the floor.
  const blocks = count || 4;
  const cols = Math.max(1, Math.min(blocks, columnsProp ?? (blocks <= 4 ? blocks : Math.ceil(Math.sqrt(blocks)))));
  const rowsN = Math.ceil(blocks / cols);
  const radius = Math.hypot(cols + 0.4, rowsN + 0.4) / 2;
  const valueRoom = showValues ? 20 : 8;
  let k = (width - 24) / (2 * radius);
  // The floor takes at most 45% of the height, so the blocks keep room to stand up.
  k = Math.max(16, Math.min(k, (height * 0.45) / radius, 96));
  const cx = width / 2;
  const cy = height - 10 - radius * k * 0.5;
  const reach = Math.max(40, cy - radius * k * 0.5 - valueRoom - 6);
  const theta = (view * Math.PI) / 180;
  const cos = Math.cos(theta);
  const sin = Math.sin(theta);
  const turnXY = (x: number, y: number) => [x * cos - y * sin, x * sin + y * cos] as const;
  const project = (x: number, y: number, z = 0) => {
    const [rx, ry] = turnXY(x, y);
    return [cx + rx * k, cy + ry * k * 0.5 - z] as const;
  };
  const points = (list: (readonly [number, number])[]) => list.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" ");
  const place = (i: number) => [(i % cols) - (cols - 1) / 2, Math.floor(i / cols) - (rowsN - 1) / 2] as const;

  const lineColor = look === "solid" ? "rgb(255 255 255 / 0.28)" : "color-mix(in oklab, var(--color-foreground) 14%, transparent)";
  const tileFill = look === "solid" ? "rgb(255 255 255 / 0.07)" : "color-mix(in oklab, var(--color-foreground) 3%, transparent)";
  const fine = look === "ticks";

  // A face's colour from where it points: light comes from the upper left, so faces turned left are
  // lighter and the lid lightest. No face is darker than the colour itself.
  const faceTone = (color: string, nx: number, lid = false) => {
    if (look === "solid") return lid ? "#ffffff" : `rgb(255 255 255 / ${(0.55 + (1 - nx) * 0.16).toFixed(2)})`;
    if (lid) return slots ? `color-mix(in oklab, ${color} 45%, ${PRISM.cyan})` : `color-mix(in oklab, ${color}, white 50%)`;
    const lift = look === "plain" ? (nx < 0 ? 30 : 8) : Math.round(6 + ((1 - nx) / 2) * 30);
    return `color-mix(in oklab, ${color}, white ${lift}%)`;
  };

  const order = Array.from({ length: blocks }, (_, i) => i).sort((a, b) => {
    const [, da] = turnXY(...place(a));
    const [, db] = turnXY(...place(b));
    return da - db;
  });

  const active = hovered ?? focused ?? selected;
  const describe = (index: number) => {
    const d = data[index]!;
    return `${d.label}: ${valueFormatter(clean(d.value))}, ${Math.round((clean(d.value) / top) * 100)}% of the tallest`;
  };

  const onKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (!count || loading) return;
    const from = focused ?? cursor.current;
    let next: number | null = null;
    if (event.key === "ArrowRight" || event.key === "ArrowDown") next = from + 1;
    else if (event.key === "ArrowLeft" || event.key === "ArrowUp") next = from - 1;
    else if (event.key === "Home") next = 0;
    else if (event.key === "End") next = count - 1;
    else if ((event.key === "Enter" || event.key === " ") && focused !== null) {
      event.preventDefault();
      activate(focused);
      return;
    } else if (event.key === "Escape") {
      setFocused(null);
      return;
    }
    if (next === null) return;
    event.preventDefault();
    const clamped = Math.min(count - 1, Math.max(0, next));
    cursor.current = clamped;
    setFocused(clamped);
    setHovered(null);
  };

  const lidPoint = (index: number) => {
    const [x, y] = place(index);
    return project(x, y, (shown[index] ?? 0) * reach);
  };
  const activeDatum = active !== null && !loading ? data[active] : undefined;
  const [tipLeft, tipTop] = active !== null ? lidPoint(active) : [0, 0];

  const buttonClass =
    "grid size-10 place-items-center rounded-full border border-[color-mix(in_oklab,var(--color-foreground)_18%,transparent)] bg-[var(--ibc-ground)] text-foreground outline-none transition-colors hover:bg-[var(--ibc-hover)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-solid focus-visible:outline-[color:var(--ibc-ring)] motion-reduce:transition-none [&_svg]:size-[18px]";
  const ground = look === "solid" ? `color-mix(in oklab, ${colors.accent} 50%, #0b1220)` : "var(--color-card)";

  return (
    <div
      data-slot="isometric-bar-chart"
      data-state={loading ? "loading" : "ready"}
      data-look={look}
      className={cn("relative w-full min-w-0", className)}
      style={
        {
          "--ibc-ring": colors.main,
          "--ibc-ground": ground,
          "--ibc-hover": `color-mix(in oklab, ${ground} 90%, var(--color-foreground))`,
          ...style,
        } as React.CSSProperties
      }
      {...props}
    >
      {/* Outside the plot, which is an image to assistive tech, so the buttons stay reachable. */}
      {rotatable ? (
        <div data-slot="isometric-bar-chart-turn" className="mb-1 flex justify-end gap-1.5">
          <button type="button" aria-label="Turn the floor left" className={buttonClass} onClick={() => turn(-1)} onPointerDown={(event) => event.stopPropagation()}>
            <IconRotate aria-hidden="true" />
          </button>
          <button type="button" aria-label="Turn the floor right" className={buttonClass} onClick={() => turn(1)} onPointerDown={(event) => event.stopPropagation()}>
            <IconRotateClockwise aria-hidden="true" />
          </button>
        </div>
      ) : null}
      <div
        ref={plotRef}
        role="img"
        tabIndex={count && !loading ? 0 : -1}
        aria-label={`${ariaLabel}. ${count} blocks. Use the arrow keys to read each one.`}
        aria-roledescription="isometric bar chart"
        aria-busy={loading || undefined}
        className={cn(
          "relative touch-pan-y rounded-xl outline-none select-none focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-solid focus-visible:outline-[color:var(--ibc-ring)]",
          rotatable && "cursor-grab active:cursor-grabbing",
        )}
        onKeyDown={onKeyDown}
        onFocus={(event) => {
          if (event.target === event.currentTarget && event.currentTarget.matches(":focus-visible")) setFocused(cursor.current);
        }}
        onBlur={() => setFocused(null)}
        onPointerDown={(event) => {
          if (!rotatable || event.button !== 0) return;
          drag.current = { x: event.clientX, angle: viewRef.current, moved: false };
        }}
        onPointerMove={(event) => {
          const start = drag.current;
          if (!start || !(event.buttons & 1)) return;
          const dx = event.clientX - start.x;
          if (!start.moved && Math.abs(dx) < 6) return;
          if (!start.moved) {
            start.moved = true;
            cancelAnimationFrame(turnFrame.current);
            event.currentTarget.setPointerCapture(event.pointerId);
            setHovered(null);
          }
          viewRef.current = start.angle - dx * 0.5;
          setView(viewRef.current);
        }}
        onPointerUp={() => {
          const start = drag.current;
          if (start?.moved) {
            onAngleChange?.(viewRef.current);
            setAnnouncement(`Turned to ${normalise(viewRef.current)} degrees`);
          }
          // Keep the drag record for this event's click, so a turn does not also pick a block.
          window.setTimeout(() => {
            drag.current = null;
          }, 0);
        }}
        onPointerCancel={() => {
          drag.current = null;
        }}
        onPointerLeave={() => setHovered(null)}
      >
        <svg width={width} height={height} aria-hidden="true" className="block overflow-visible">
          <g data-slot="isometric-bar-chart-floor" className={cn(loading && "animate-pulse motion-reduce:animate-none")}>
            <polygon
              points={points([
                project(-cols / 2 - 0.2, -rowsN / 2 - 0.2),
                project(cols / 2 + 0.2, -rowsN / 2 - 0.2),
                project(cols / 2 + 0.2, rowsN / 2 + 0.2),
                project(-cols / 2 - 0.2, rowsN / 2 + 0.2),
              ])}
              fill={tileFill}
              stroke={lineColor}
              strokeWidth={1}
            />
            {Array.from({ length: cols - 1 }, (_, c) => {
              const x = -cols / 2 + c + 1;
              return <line key={`c${c}`} x1={project(x, -rowsN / 2 - 0.2)[0]} y1={project(x, -rowsN / 2 - 0.2)[1]} x2={project(x, rowsN / 2 + 0.2)[0]} y2={project(x, rowsN / 2 + 0.2)[1]} stroke={lineColor} strokeWidth={1} />;
            })}
            {Array.from({ length: rowsN - 1 }, (_, r) => {
              const y = -rowsN / 2 + r + 1;
              return <line key={`r${r}`} x1={project(-cols / 2 - 0.2, y)[0]} y1={project(-cols / 2 - 0.2, y)[1]} x2={project(cols / 2 + 0.2, y)[0]} y2={project(cols / 2 + 0.2, y)[1]} stroke={lineColor} strokeWidth={1} />;
            })}
          </g>

          {!loading
            ? order.map((i) => {
                const d = data[i];
                if (!d) return null;
                const [x, y] = place(i);
                const z = (shown[i] ?? 0) * reach;
                const color = d.color ?? colors.main;
                const dimmed = selected !== null && selected !== i;
                const foot = CORNERS.map(([dx, dy]) => [x + dx, y + dy] as const);
                const sides = SIDES.map((side) => {
                  const [nxr, nyr] = turnXY(side.nx, side.ny);
                  return { ...side, nxr, nyr };
                }).filter((side) => side.nyr > 0.001);
                const lid = foot.map(([fx, fy]) => project(fx, fy, z));
                return (
                  <g
                    key={d.id ?? `${d.label}-${i}`}
                    data-slot="isometric-bar-chart-block"
                    data-state={selected === i ? "selected" : undefined}
                    style={{ opacity: dimmed ? 0.42 : 1, transition: motion ? "opacity 200ms ease-out" : undefined }}
                    onPointerEnter={(event) => {
                      if (event.pointerType === "mouse" && !drag.current?.moved) setHovered(i);
                    }}
                    onPointerLeave={() => setHovered((h) => (h === i ? null : h))}
                    onClick={() => {
                      if (drag.current?.moved) return;
                      cursor.current = i;
                      activate(i);
                    }}
                  >
                    {/* A flat shadow on the floor, offset away from the light. */}
                    <polygon
                      points={points(foot.map(([fx, fy]) => project(fx + 0.06, fy + 0.06)))}
                      fill={look === "solid" ? "rgb(0 0 0 / 0.14)" : "color-mix(in oklab, var(--color-foreground) 9%, transparent)"}
                    />
                    {sides.map((side) => {
                      const a = foot[side.from]!;
                      const b = foot[side.to]!;
                      const tone = faceTone(color, side.nxr);
                      const face = [project(a[0], a[1]), project(b[0], b[1]), project(b[0], b[1], z), project(a[0], a[1], z)];
                      if (!fine) return <polygon key={side.from} points={points(face)} fill={tone} />;
                      // On Ticks a face is a pale panel crossed by a fine line every 4px of height.
                      const lines = Math.floor(z / 4);
                      return (
                        <g key={side.from}>
                          <polygon points={points(face)} fill={`color-mix(in oklab, ${tone} 24%, transparent)`} />
                          {Array.from({ length: lines }, (_, n) => {
                            const h = (n + 0.5) * 4;
                            const p = project(a[0], a[1], h);
                            const q = project(b[0], b[1], h);
                            return <line key={n} x1={p[0]} y1={p[1]} x2={q[0]} y2={q[1]} stroke={tone} strokeWidth={2} />;
                          })}
                        </g>
                      );
                    })}
                    <polygon
                      points={points(lid)}
                      fill={faceTone(color, 0, true)}
                      stroke={active === i ? "var(--color-foreground)" : "none"}
                      strokeWidth={1.5}
                      strokeLinejoin="round"
                    />
                    {showValues ? (
                      <text
                        x={lidPoint(i)[0]}
                        y={Math.min(...lid.map((p) => p[1])) - 6}
                        textAnchor="middle"
                        fontSize={11}
                        fontWeight={600}
                        fill="var(--color-foreground)"
                        className="tabular-nums"
                        style={{ paintOrder: "stroke", stroke: look === "solid" ? "none" : "var(--color-card)", strokeWidth: 3, strokeLinejoin: "round" }}
                      >
                        {valueFormatter(clean(d.value))}
                      </text>
                    ) : null}
                  </g>
                );
              })
            : null}
        </svg>
        {activeDatum ? (
          <div
            aria-hidden="true"
            data-slot="isometric-bar-chart-tooltip"
            className="pointer-events-none absolute z-10 grid min-w-28 origin-bottom -translate-x-1/2 -translate-y-full gap-0.5 rounded-lg border border-[color-mix(in_oklab,var(--color-popover-foreground)_14%,transparent)] bg-[var(--color-popover)] [--foreground:var(--color-popover-foreground)] [--muted-foreground:color-mix(in_oklab,var(--color-popover-foreground)_72%,transparent)] [--color-foreground:var(--color-popover-foreground)] [--color-muted-foreground:color-mix(in_oklab,var(--color-popover-foreground)_72%,transparent)] px-2.5 py-1.5 text-[var(--color-popover-foreground)] shadow-md transition-[left,top,opacity,scale] duration-150 ease-out starting:scale-95 starting:opacity-0 motion-reduce:transition-none"
            style={{ left: Math.min(width - 64, Math.max(64, tipLeft)), top: tipTop - (showValues ? 26 : 10) - k * HALF * 0.5 }}
          >
            <span className="flex items-center gap-1.5 text-[11px] leading-4 font-medium">
              <span className="size-2 shrink-0 rotate-45 rounded-[1px]" style={{ background: activeDatum.color ?? colors.main }} />
              {activeDatum.label}
            </span>
            <span className="text-sm leading-5 font-semibold tabular-nums">{valueFormatter(clean(activeDatum.value))}</span>
          </div>
        ) : null}
      </div>

      {showKey && !loading ? (
        <ul data-slot="isometric-bar-chart-key" aria-hidden="true" className="mt-3 flex flex-wrap gap-x-4 gap-y-1.5 text-xs text-muted-foreground">
          {data.map((d, i) => (
            <li
              key={d.id ?? `${d.label}-${i}`}
              data-state={selected === i ? "selected" : undefined}
              className={cn("flex items-center gap-1.5", active === i && "font-semibold text-foreground")}
            >
              <span className="size-2 shrink-0 rotate-45 rounded-[1px]" style={{ background: d.color ?? colors.main }} />
              {d.label}
              <span className="tabular-nums text-foreground">{valueFormatter(clean(d.value))}</span>
            </li>
          ))}
        </ul>
      ) : null}

      <p className="sr-only" aria-live="polite">
        {loading ? "Loading" : focused !== null && data[focused] ? describe(focused) : announcement}
      </p>
      {!loading ? (
        <div className="sr-only">
          <table>
            <caption>{ariaLabel}</caption>
            <thead>
              <tr>
                <th scope="col">Block</th>
                <th scope="col">Value</th>
              </tr>
            </thead>
            <tbody>
              {data.map((d, i) => (
                <tr key={d.id ?? `${d.label}-${i}`}>
                  <th scope="row">{d.label}</th>
                  <td>{valueFormatter(clean(d.value))}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}
    </div>
  );
}

export { IsometricBarChart };

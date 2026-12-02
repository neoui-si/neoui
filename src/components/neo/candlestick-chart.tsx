"use client";

import * as React from "react";
import { IconArrowDownRight, IconArrowRight, IconArrowUpRight } from "@tabler/icons-react";

import { cn } from "@/lib/utils";
import { PRISM, lookFill, useLookColors, useSlotColors, type ChartCardLook } from "./chart-card";
import { ChartEmpty } from "./chart-empty";

/**
 * neo/ui: open, high, low and close per period as candles over a volume pane. A period that
 * closed up is filled and one that closed down is hollow, so direction never rests on colour. A
 * crosshair follows the pointer or the arrow keys with a price tag on the axis and a tooltip.
 */
export interface Candle {
  /** Period label, e.g. "4 Nov" or "09:30". */
  label: string;
  open: number;
  high: number;
  low: number;
  close: number;
  volume?: number;
}

export interface CandlestickChartProps extends Omit<React.ComponentProps<"div">, "children"> {
  data: Candle[];
  /** Height of the price pane in pixels. Defaults to 240. */
  height?: number;
  /** Draw the volume pane. Defaults to true when any candle has a volume. */
  showVolume?: boolean;
  /** Height of the volume pane in pixels. Defaults to 56. */
  volumeHeight?: number;
  /** A dashed line and axis tag at the last close. Defaults to true. */
  showLastPrice?: boolean;
  /** Any CSS colour for periods that closed up. Defaults to the look's own. */
  upColor?: string;
  /** Any CSS colour for periods that closed down. Defaults to the look's own. */
  downColor?: string;
  formatPrice?: (value: number) => string;
  formatVolume?: (value: number) => string;
  /** Called with the candle under the crosshair, and with null when it leaves. */
  onActiveChange?: (candle: Candle | null, index: number | null) => void;
  /** Open each candle from its opening price on mount. Defaults to true; reduced motion skips it. */
  animate?: boolean;
  /** Shown in place of the chart when there are no candles. */
  empty?: React.ReactNode;
  locale?: string;
  /** The card look to follow. Defaults to vivid. */
  look?: ChartCardLook;
  /** Any CSS colour for the last-price line. Defaults to the first chart colour. */
  accent?: string;
}

const GUTTER = 56;
const PANE_GAP = 10;
const PAD = 10;
const MINUS = "−";

/** A tooltip sits on the popover colour, so a card's see-through text tokens must not reach it. */
const popoverTokens = {
  "--foreground": "var(--color-popover-foreground)",
  "--muted-foreground": "color-mix(in oklab, var(--color-popover-foreground) 72%, transparent)",
  "--color-foreground": "var(--color-popover-foreground)",
  "--color-muted-foreground": "color-mix(in oklab, var(--color-popover-foreground) 72%, transparent)",
} as React.CSSProperties;

function niceStep(span: number, count: number) {
  const raw = span / Math.max(1, count);
  const magnitude = 10 ** Math.floor(Math.log10(raw));
  const n = raw / magnitude;
  return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 2.5 ? 2.5 : n <= 5 ? 5 : 10) * magnitude;
}

function useDirectionColors(look: ChartCardLook, accent: string, upColor?: string, downColor?: string) {
  const colors = useLookColors(look, accent);
  const slots = useSlotColors(look);
  const lift = (c: string) => `color-mix(in oklab, ${c}, white var(--look-lift, 0%))`;
  const base =
    look === "solid"
      ? { up: "#ffffff", down: "#ffffff" }
      : slots
        ? { up: PRISM.cyan as string, down: PRISM.magenta as string }
        : look === "plain"
          ? { up: colors.main, down: colors.main }
          : { up: lift("#16a34a"), down: lift("#f43f5e") };
  return { colors, up: upColor ?? base.up, down: downColor ?? base.down };
}

/** A hollow body: a faint wash inside an outline, or faint ticks inside it on the Ticks look. */
function hollowFill(look: ChartCardLook, color: string): React.CSSProperties {
  const outline = `inset 0 0 0 1.5px ${color}`;
  if (look === "ticks")
    return {
      background: `repeating-linear-gradient(to top, color-mix(in oklab, ${color} 34%, transparent) 0 3px, transparent 3px 5px)`,
      boxShadow: outline,
    };
  return { background: `color-mix(in oklab, ${color} 12%, transparent)`, boxShadow: outline };
}

function CandlestickChartView({
  data,
  height = 240,
  showVolume: showVolumeProp,
  volumeHeight = 56,
  showLastPrice = true,
  upColor,
  downColor,
  formatPrice: formatPriceProp,
  formatVolume: formatVolumeProp,
  onActiveChange,
  animate = true,
  locale,
  look = "vivid",
  accent = "var(--color-chart-1)",
  className,
  style,
  "aria-label": ariaLabel,
  ...props
}: Omit<CandlestickChartProps, "empty">) {
  const { colors, up, down } = useDirectionColors(look, accent, upColor, downColor);
  const n = data.length;
  const showVolume = showVolumeProp ?? data.some((c) => c.volume != null);
  const total = height + (showVolume ? PANE_GAP + volumeHeight : 0);

  const price = React.useMemo(
    () => new Intl.NumberFormat(locale, { minimumFractionDigits: 2, maximumFractionDigits: 2 }),
    [locale],
  );
  const compact = React.useMemo(
    () => new Intl.NumberFormat(locale, { notation: "compact", maximumFractionDigits: 1 }),
    [locale],
  );
  const percent = React.useMemo(
    () => new Intl.NumberFormat(locale, { style: "percent", minimumFractionDigits: 1, maximumFractionDigits: 1 }),
    [locale],
  );
  const formatPrice = formatPriceProp ?? ((v: number) => price.format(v));
  const formatVolume = formatVolumeProp ?? ((v: number) => compact.format(v));

  const { lo, hi, ticks, maxVolume } = React.useMemo(() => {
    let min = Infinity;
    let max = -Infinity;
    let vol = 0;
    for (const c of data) {
      min = Math.min(min, c.low);
      max = Math.max(max, c.high);
      vol = Math.max(vol, c.volume ?? 0);
    }
    if (min === max) {
      min -= 1;
      max += 1;
    }
    const pad = (max - min) * 0.06;
    const step = niceStep(max - min, 4);
    const out: number[] = [];
    for (let t = Math.ceil((min - pad) / step) * step; t <= max + pad + 1e-9; t += step) out.push(Number(t.toFixed(10)));
    return { lo: min - pad, hi: max + pad, ticks: out, maxVolume: vol || 1 };
  }, [data]);

  const y = (v: number) => PAD + ((hi - v) / (hi - lo || 1)) * (height - PAD * 2);
  const valueAt = (py: number) => hi - ((py - PAD) / (height - PAD * 2)) * (hi - lo);
  const centre = (i: number) => ((i + 0.5) / n) * 100;
  const bodyWidth = `min(14px, ${(64 / n).toFixed(3)}%)`;

  const plotRef = React.useRef<HTMLDivElement>(null);
  const [hover, setHover] = React.useState<{ index: number; y: number | null } | null>(null);
  const [focused, setFocused] = React.useState<number | null>(null);
  const [cursor, setCursor] = React.useState(n - 1);
  const pressed = React.useRef(false);

  const activeIndex = hover?.index ?? focused;
  const activeCandle = activeIndex != null ? data[activeIndex] : undefined;
  const crossY =
    hover?.y != null ? hover.y : activeCandle && focused != null ? y(activeCandle.close) : null;

  const reported = React.useRef<number | null>(null);
  React.useEffect(() => {
    if (reported.current === activeIndex) return;
    reported.current = activeIndex;
    onActiveChange?.(activeIndex != null ? (data[activeIndex] ?? null) : null, activeIndex);
  }, [activeIndex, data, onActiveChange]);

  const pointAt = (clientX: number, clientY: number) => {
    const node = plotRef.current;
    if (!node || !n) return null;
    const rect = node.getBoundingClientRect();
    const innerW = rect.width - GUTTER;
    const px = Math.min(innerW - 0.01, Math.max(0, clientX - rect.left));
    const py = clientY - rect.top;
    return {
      index: Math.min(n - 1, Math.floor((px / innerW) * n)),
      y: py >= 0 && py <= height ? py : null,
    };
  };

  const onKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (!n) return;
    const from = focused ?? Math.min(cursor, n - 1);
    let next: number | null = null;
    if (event.key === "ArrowRight" || event.key === "ArrowUp") next = from + 1;
    else if (event.key === "ArrowLeft" || event.key === "ArrowDown") next = from - 1;
    else if (event.key === "PageUp") next = from + 5;
    else if (event.key === "PageDown") next = from - 5;
    else if (event.key === "Home") next = 0;
    else if (event.key === "End") next = n - 1;
    else if (event.key === "Escape") {
      setFocused(null);
      return;
    }
    if (next == null) return;
    event.preventDefault();
    const clamped = Math.min(n - 1, Math.max(0, next));
    setCursor(clamped);
    setFocused(clamped);
    setHover(null);
  };

  const describe = (c: Candle) => {
    const change = c.close - c.open;
    const ratio = c.open !== 0 ? change / Math.abs(c.open) : 0;
    const sign = change > 0 ? "+" : change < 0 ? MINUS : "";
    return { change, ratio, text: `${sign}${percent.format(Math.abs(ratio))}`, up: change >= 0 };
  };

  const first = data[0];
  const last = data[n - 1];
  let highest = first;
  let lowest = first;
  let ups = 0;
  for (const c of data) {
    if (highest && c.high > highest.high) highest = c;
    if (lowest && c.low < lowest.low) lowest = c;
    if (c.close >= c.open) ups += 1;
  }
  const summary = [
    `${ariaLabel ?? "Candlestick chart"}.`,
    first && last ? `${n} periods from ${first.label} to ${last.label}.` : "",
    first && last ? `Opened at ${formatPrice(first.open)} and closed at ${formatPrice(last.close)}.` : "",
    highest ? `Highest ${formatPrice(highest.high)} on ${highest.label}.` : "",
    lowest ? `Lowest ${formatPrice(lowest.low)} on ${lowest.label}.` : "",
    `${ups} closed up, ${n - ups} closed down.`,
  ]
    .filter(Boolean)
    .join(" ");

  const stagger = Math.min(18, 360 / Math.max(1, n));
  const motion = animate ? "motion-reduce:[animation:none]" : "[animation:none]";
  const ground = look === "solid" ? `color-mix(in oklab, ${colors.accent} 50%, #0b1220)` : "var(--color-card)";
  const labelEvery = Math.max(1, Math.ceil(n / 5));
  const lastY = last ? y(last.close) : 0;

  return (
    <div
      data-slot="candlestick-chart"
      data-look={look}
      className={cn("flex min-w-0 flex-col gap-2", className)}
      style={{ "--n-main": colors.main, "--n-ground": ground, ...style } as React.CSSProperties}
      {...props}
    >
      <style href="neo-candlestick-chart" precedence="default">
        {`@keyframes neo-candle-open{from{transform:scaleY(0)}}@keyframes neo-candle-fade{from{opacity:0}}`}
      </style>
      <div
        ref={plotRef}
        data-slot="candlestick-chart-plot"
        data-state={activeIndex != null ? "active" : "idle"}
        role="img"
        aria-roledescription="candlestick chart"
        aria-label={`${summary} Use the arrow keys to read each period.`}
        tabIndex={n ? 0 : -1}
        onKeyDown={onKeyDown}
        onFocus={(event) => {
          if (event.target === event.currentTarget && event.currentTarget.matches(":focus-visible")) setFocused(Math.min(cursor, n - 1));
        }}
        onBlur={() => setFocused(null)}
        onPointerDown={(event) => {
          pressed.current = true;
          if (event.pointerType !== "mouse") event.currentTarget.setPointerCapture(event.pointerId);
          setHover(pointAt(event.clientX, event.clientY));
        }}
        onPointerMove={(event) => {
          if (event.pointerType === "mouse" || pressed.current) setHover(pointAt(event.clientX, event.clientY));
        }}
        onPointerUp={(event) => {
          pressed.current = false;
          if (event.pointerType !== "mouse") setHover(null);
        }}
        onPointerCancel={() => {
          pressed.current = false;
          setHover(null);
        }}
        onPointerLeave={(event) => {
          if (event.pointerType === "mouse") setHover(null);
        }}
        className="relative w-full touch-pan-y rounded-lg outline-none select-none focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-solid focus-visible:outline-[color:var(--n-main)]"
        style={{ height: total }}
      >
        <div aria-hidden="true" className="absolute inset-y-0 left-0" style={{ right: GUTTER }}>
          {/* Grid. */}
          {ticks.map((tick) => (
            <div
              key={tick}
              className="absolute inset-x-0 h-px bg-foreground/[0.08]"
              style={{ top: y(tick) }}
            />
          ))}
          {showVolume ? (
            <div className="absolute inset-x-0 h-px bg-foreground/[0.12]" style={{ top: total }} />
          ) : null}

          {/* Last close. */}
          {showLastPrice && last ? (
            <div
              data-slot="candlestick-chart-last"
              className="absolute inset-x-0 border-t border-dashed"
              style={{ top: lastY, borderColor: colors.main }}
            />
          ) : null}

          {/* Crosshair, behind the candles so a body stays readable. */}
          {activeIndex != null ? (
            <div
              data-slot="candlestick-chart-crosshair"
              className="absolute inset-y-0 w-px -translate-x-1/2 bg-foreground/40"
              style={{ left: `${centre(activeIndex)}%` }}
            />
          ) : null}
          {crossY != null ? (
            <div className="absolute inset-x-0 h-px border-t border-dashed border-foreground/45" style={{ top: crossY }} />
          ) : null}

          {data.map((c, i) => {
            const isUp = c.close >= c.open;
            const color = isUp ? up : down;
            const top = y(Math.max(c.open, c.close));
            const bottom = y(Math.min(c.open, c.close));
            const bodyH = Math.max(1.5, bottom - top);
            const delay = Math.round(i * stagger);
            const left = `${centre(i)}%`;
            const isActive = i === activeIndex;
            return (
              <React.Fragment key={`${c.label}-${i}`}>
                <div
                  data-slot="candlestick-chart-wick"
                  className={cn("absolute w-[1.5px] -translate-x-1/2", motion)}
                  style={{
                    left,
                    top: y(c.high),
                    height: Math.max(0, top - y(c.high)),
                    backgroundColor: color,
                    animation: `neo-candle-fade 240ms ease-out ${delay + 240}ms both`,
                  }}
                />
                <div
                  data-slot="candlestick-chart-wick"
                  className={cn("absolute w-[1.5px] -translate-x-1/2", motion)}
                  style={{
                    left,
                    top: top + bodyH,
                    height: Math.max(0, y(c.low) - (top + bodyH)),
                    backgroundColor: color,
                    animation: `neo-candle-fade 240ms ease-out ${delay + 240}ms both`,
                  }}
                />
                <div
                  data-slot="candlestick-chart-body"
                  data-state={isUp ? "up" : "down"}
                  className={cn("absolute rounded-[2px]", motion)}
                  style={{
                    left,
                    width: bodyWidth,
                    marginLeft: `calc(${bodyWidth} / -2)`,
                    top,
                    height: bodyH,
                    ...(isUp ? { background: lookFill(look, color) } : hollowFill(look, color)),
                    outline: isActive ? `1.5px solid var(--color-foreground)` : undefined,
                    outlineOffset: 1.5,
                    // Each body opens from its opening price: up candles grow upward, down ones downward.
                    transformOrigin: isUp ? "bottom" : "top",
                    animation: `neo-candle-open 420ms cubic-bezier(0.2,0.8,0.2,1) ${delay}ms both`,
                  }}
                />
                {showVolume && c.volume != null ? (
                  <div
                    data-slot="candlestick-chart-volume"
                    className={cn("absolute rounded-t-[2px]", motion)}
                    style={{
                      left,
                      width: bodyWidth,
                      marginLeft: `calc(${bodyWidth} / -2)`,
                      top: total - (c.volume / maxVolume) * volumeHeight,
                      height: (c.volume / maxVolume) * volumeHeight,
                      background: lookFill(look, color, color, !isActive),
                      transformOrigin: "bottom",
                      animation: `neo-candle-open 380ms cubic-bezier(0.2,0.8,0.2,1) ${delay + 80}ms both`,
                    }}
                  />
                ) : null}
              </React.Fragment>
            );
          })}
        </div>

        {/* Price axis. */}
        <div aria-hidden="true" className="absolute inset-y-0 right-0" style={{ width: GUTTER }}>
          {ticks.map((tick) =>
            showLastPrice && last && Math.abs(y(tick) - lastY) < 12 ? null : (
              <span
                key={tick}
                className="absolute left-2 -translate-y-1/2 text-[11px] leading-none text-muted-foreground tabular-nums"
                style={{ top: y(tick) }}
              >
                {formatPrice(tick)}
              </span>
            ),
          )}
          {showLastPrice && last ? (
            <span
              className="absolute left-1 -translate-y-1/2 rounded-md border bg-[var(--n-ground)] px-1 py-0.5 text-[11px] leading-none font-semibold text-foreground tabular-nums"
              style={{ top: lastY, borderColor: colors.main }}
            >
              {formatPrice(last.close)}
            </span>
          ) : null}
          {crossY != null ? (
            <span
              data-slot="candlestick-chart-price-tag"
              className="absolute left-1 z-10 -translate-y-1/2 rounded-md bg-foreground px-1 py-0.5 text-[11px] leading-none font-semibold text-[color:var(--n-ground)] tabular-nums"
              style={{ top: crossY }}
            >
              {formatPrice(valueAt(crossY))}
            </span>
          ) : null}
          {showVolume ? (
            <span
              className="absolute left-2 text-[11px] leading-none text-muted-foreground tabular-nums"
              style={{ top: height + PANE_GAP }}
            >
              {formatVolume(maxVolume)}
            </span>
          ) : null}
        </div>

        {activeCandle && activeIndex != null ? (
          <div
            data-slot="candlestick-chart-tooltip"
            aria-hidden="true"
            className="pointer-events-none absolute top-1 z-20 min-w-36 rounded-lg border bg-[var(--color-popover)] px-3 py-2 text-xs whitespace-nowrap text-[var(--color-popover-foreground)] shadow-lg shadow-black/5"
            style={{
              ...popoverTokens,
              ...(centre(activeIndex) > 50
                ? { right: `calc(${GUTTER}px + (100% - ${GUTTER}px) * ${(1 - centre(activeIndex) / 100).toFixed(4)} + 14px)` }
                : { left: `calc((100% - ${GUTTER}px) * ${(centre(activeIndex) / 100).toFixed(4)} + 14px)` }),
            }}
          >
            {(() => {
              const info = describe(activeCandle);
              const Arrow = info.change > 0 ? IconArrowUpRight : info.change < 0 ? IconArrowDownRight : IconArrowRight;
              const color = info.up ? up : down;
              return (
                <div className="grid gap-1.5">
                  <div className="flex items-center justify-between gap-4">
                    <span className="flex items-center gap-1.5 text-muted-foreground">
                      <span
                        className="size-2.5 rounded-sm"
                        style={info.up ? { backgroundColor: color } : { boxShadow: `inset 0 0 0 1.5px ${color}` }}
                      />
                      {activeCandle.label}
                    </span>
                    <span className="flex items-center gap-0.5 font-semibold text-foreground tabular-nums">
                      <Arrow size={13} stroke={2.2} />
                      {info.text}
                    </span>
                  </div>
                  <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-0.5 tabular-nums">
                    {(
                      [
                        ["Open", activeCandle.open],
                        ["High", activeCandle.high],
                        ["Low", activeCandle.low],
                        ["Close", activeCandle.close],
                      ] as const
                    ).map(([name, value]) => (
                      <React.Fragment key={name}>
                        <dt className="text-muted-foreground">{name}</dt>
                        <dd className="text-right font-medium text-foreground">{formatPrice(value)}</dd>
                      </React.Fragment>
                    ))}
                    {activeCandle.volume != null ? (
                      <>
                        <dt className="border-t pt-1 text-muted-foreground">Volume</dt>
                        <dd className="border-t pt-1 text-right font-medium text-foreground">
                          {formatVolume(activeCandle.volume)}
                        </dd>
                      </>
                    ) : null}
                  </dl>
                </div>
              );
            })()}
          </div>
        ) : null}
      </div>

      <div aria-hidden="true" className="relative h-4 text-[11px] text-muted-foreground" style={{ marginRight: GUTTER }}>
        {data.map((c, i) =>
          i % labelEvery === Math.floor(labelEvery / 2) ? (
            <span
              key={`${c.label}-${i}`}
              className="absolute top-0 -translate-x-1/2 whitespace-nowrap"
              style={{ left: `${centre(i)}%` }}
            >
              {c.label}
            </span>
          ) : null,
        )}
      </div>

      <p className="sr-only" aria-live="polite">
        {focused != null && data[focused]
          ? `${data[focused].label}: open ${formatPrice(data[focused].open)}, high ${formatPrice(
              data[focused].high,
            )}, low ${formatPrice(data[focused].low)}, close ${formatPrice(data[focused].close)}, ${
              describe(data[focused]).up ? "up" : "down"
            } ${describe(data[focused]).text}${
              data[focused].volume != null ? `, volume ${formatVolume(data[focused].volume)}` : ""
            }`
          : ""}
      </p>
      <div className="sr-only">
        <table>
          <caption>{ariaLabel ?? "Candlestick chart"}</caption>
          <thead>
            <tr>
              <th scope="col">Period</th>
              <th scope="col">Open</th>
              <th scope="col">High</th>
              <th scope="col">Low</th>
              <th scope="col">Close</th>
              {showVolume ? <th scope="col">Volume</th> : null}
            </tr>
          </thead>
          <tbody>
            {data.map((c, i) => (
              <tr key={`${c.label}-${i}`}>
                <th scope="row">{c.label}</th>
                <td>{formatPrice(c.open)}</td>
                <td>{formatPrice(c.high)}</td>
                <td>{formatPrice(c.low)}</td>
                <td>{formatPrice(c.close)}</td>
                {showVolume ? <td>{c.volume != null ? formatVolume(c.volume) : ""}</td> : null}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

/** neo/ui: with no candles, show an empty state in place of an empty frame. */
function CandlestickChart({ empty, ...props }: CandlestickChartProps) {
  if (props.data.length === 0)
    return empty ?? <ChartEmpty className={props.className} description="There are no periods to draw yet." />;
  return <CandlestickChartView {...props} />;
}

export { CandlestickChart };

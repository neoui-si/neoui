"use client";

import * as React from "react";

import { cn } from "@/lib/utils";
import { ChartEmpty } from "./chart-empty";
import { PRISM, lookFill, useLookColors, useSlotColors, type ChartCardLook } from "./chart-card";

/**
 * neo/ui: days as cells, coloured by how much happened on each, either as weeks side by side
 * like a contribution graph or as one month set out like a wall calendar whose days fill from
 * the bottom. Weeks carry a bar of their total, the legend filters the grid to one level, and
 * the arrow keys move by day and week.
 */

export interface CalendarHeatmapDatum {
  /** ISO date, YYYY-MM-DD. Several entries on one day are added together. */
  date: string;
  value: number;
}

/** One day as the chart sees it, passed to `onValueChange` and `renderTooltip`. */
export interface CalendarHeatmapDay {
  date: string;
  value: number;
  /** 0 for an empty day, up to `levels - 1` for the busiest. */
  level: number;
}

export interface CalendarHeatmapProps
  extends Omit<React.ComponentProps<"div">, "children" | "defaultValue" | "onChange"> {
  data: CalendarHeatmapDatum[];
  /** "weeks" is a column per week, like a contribution graph; "month" is one month as a calendar. */
  mode?: "weeks" | "month";
  /** Week columns in "weeks" mode. Defaults to 26. */
  weeks?: number;
  /** Last day that has happened, YYYY-MM-DD. Later days show as blank. Defaults to the latest date in `data`. */
  endDate?: string;
  /** The month for "month" mode, YYYY-MM. Defaults to the month of `endDate`. */
  month?: string;
  /** 1 starts weeks on Monday, 0 on Sunday. Defaults to 1. */
  weekStartsOn?: 0 | 1;
  /** Colour steps including the empty one. Defaults to 5. */
  levels?: number;
  /** The value that reaches the top level. Defaults to the busiest day shown. */
  max?: number;
  /** What the values count, in the plural, e.g. "sessions". */
  unit?: string;
  formatValue?: (value: number) => string;
  formatDate?: (date: Date) => string;
  /** The selected day, YYYY-MM-DD, or null. */
  value?: string | null;
  defaultValue?: string | null;
  /** Called when a day is clicked or chosen with Enter. Choosing the selected day clears it. */
  onValueChange?: (date: string | null, day: CalendarHeatmapDay | null) => void;
  /** A bar under each week column for its total, in "weeks" mode. Defaults to true. */
  showWeekTotals?: boolean;
  /** The level key, which also filters the grid. Defaults to true. */
  showLegend?: boolean;
  /** Total, active days and the longest run under the grid. Defaults to true. */
  showSummary?: boolean;
  /** Replace the tooltip body for a hovered or focused day. */
  renderTooltip?: (day: CalendarHeatmapDay, date: Date) => React.ReactNode;
  locale?: string;
  /** The card look to follow. Defaults to vivid. */
  look?: ChartCardLook;
  /** Any CSS colour. Defaults to the first chart colour. */
  accent?: string;
  /** Shown when `data` is empty. A string becomes the empty state's title. */
  empty?: React.ReactNode;
  disabled?: boolean;
  /** Adds a hidden input holding the selected date, for forms. */
  name?: string;
}

const MS_DAY = 86_400_000;
const GAP = 3;
const LABEL_W = 30;

function parseKey(key: string | undefined | null): Date | null {
  const match = key ? /^(\d{4})-(\d{2})(?:-(\d{2}))?$/.exec(key) : null;
  if (!match) return null;
  return new Date(Number(match[1]), Number(match[2]) - 1, match[3] ? Number(match[3]) : 1);
}

function toKey(date: Date) {
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${m}-${d}`;
}

// Calendar days, so a daylight-saving change never skips or doubles one.
function addDays(date: Date, days: number) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + days);
}

function daysBetween(a: Date, b: Date) {
  return Math.round((b.getTime() - a.getTime()) / MS_DAY);
}

function weekStart(date: Date, startsOn: number) {
  return addDays(date, -((date.getDay() - startsOn + 7) % 7));
}

function clampDate(date: Date, lo: Date, hi: Date) {
  return date < lo ? lo : date > hi ? hi : date;
}

/** A tooltip sits on the popover colour, so a card's see-through text tokens must not reach it. */
const popoverTokens = {
  "--foreground": "var(--popover-foreground)",
  "--muted-foreground": "color-mix(in oklab, var(--popover-foreground) 72%, transparent)",
  "--color-foreground": "var(--popover-foreground)",
  "--color-muted-foreground": "color-mix(in oklab, var(--popover-foreground) 72%, transparent)",
} as React.CSSProperties;

const STYLE = `@keyframes calendar-heatmap-in{from{opacity:0;transform:scale(.45)}}@keyframes calendar-heatmap-rise{from{transform:scaleY(0)}}@keyframes calendar-heatmap-fill{from{transform:scaleY(0)}}@media (prefers-reduced-motion: reduce){[data-slot^=calendar-heatmap]{animation:none!important;transition:none!important}}`;

function CalendarHeatmap({
  data,
  mode = "weeks",
  weeks = 26,
  endDate,
  month,
  weekStartsOn = 1,
  levels: levelCount = 5,
  max: maxProp,
  unit = "events",
  formatValue,
  formatDate,
  value,
  defaultValue = null,
  onValueChange,
  showWeekTotals = true,
  showLegend = true,
  showSummary = true,
  renderTooltip,
  locale = "en-GB",
  look = "vivid",
  accent = "var(--color-chart-1)",
  empty,
  disabled = false,
  name,
  className,
  style,
  "aria-label": ariaLabel,
  ...props
}: CalendarHeatmapProps) {
  const colors = useLookColors(look, accent);
  const slots = useSlotColors(look);
  const id = React.useId();
  const rootRef = React.useRef<HTMLDivElement>(null);
  const scrollRef = React.useRef<HTMLDivElement>(null);
  const cellRefs = React.useRef(new Map<string, HTMLDivElement>());
  const keyed = React.useRef(false);
  const levels = Math.max(2, Math.round(levelCount));

  const number = React.useMemo(() => new Intl.NumberFormat(locale), [locale]);
  const fmtValue = formatValue ?? ((v: number) => number.format(v));
  const dateFormat = React.useMemo(
    () => new Intl.DateTimeFormat(locale, { weekday: "short", day: "numeric", month: "short", year: "numeric" }),
    [locale],
  );
  const fmtDate = formatDate ?? ((d: Date) => dateFormat.format(d));
  const monthShort = React.useMemo(() => new Intl.DateTimeFormat(locale, { month: "short" }), [locale]);
  const monthLong = React.useMemo(() => new Intl.DateTimeFormat(locale, { month: "long", year: "numeric" }), [locale]);
  const weekdayShort = React.useMemo(() => new Intl.DateTimeFormat(locale, { weekday: "short" }), [locale]);

  // Sum each day; anything below zero counts as nothing happening.
  const totals = React.useMemo(() => {
    const map = new Map<string, number>();
    for (const row of data) {
      const date = parseKey(row.date);
      if (!date || !Number.isFinite(row.value)) continue;
      const key = toKey(date);
      map.set(key, (map.get(key) ?? 0) + Math.max(0, row.value));
    }
    return map;
  }, [data]);

  const latest = React.useMemo(() => {
    let best: string | null = null;
    for (const key of totals.keys()) if (!best || key > best) best = key;
    return best;
  }, [totals]);

  // The days on show: `first` to `last` are real, the rest of the grid is blank.
  const range = React.useMemo(() => {
    const end = parseKey(endDate) ?? parseKey(latest) ?? new Date();
    if (mode === "month") {
      const start = parseKey(month) ?? new Date(end.getFullYear(), end.getMonth(), 1);
      const monthEnd = new Date(start.getFullYear(), start.getMonth() + 1, 0);
      const last = endDate && end < monthEnd ? end : monthEnd;
      const gridStart = weekStart(start, weekStartsOn);
      const columns = Math.ceil((daysBetween(gridStart, monthEnd) + 1) / 7);
      return { gridStart, first: start, last: last < start ? start : last, columns, open: last < start };
    }
    const columns = Math.max(1, Math.round(weeks));
    const gridStart = addDays(weekStart(end, weekStartsOn), -(columns - 1) * 7);
    return { gridStart, first: gridStart, last: end, columns, open: false };
  }, [endDate, latest, mode, month, weeks, weekStartsOn]);

  const days = React.useMemo(() => {
    const list: { key: string; date: Date; value: number; index: number; valid: boolean }[] = [];
    for (let i = 0; i < range.columns * 7; i += 1) {
      const date = addDays(range.gridStart, i);
      const key = toKey(date);
      const valid = !range.open && date >= range.first && date <= range.last;
      list.push({ key, date, value: valid ? (totals.get(key) ?? 0) : 0, index: i, valid });
    }
    return list;
  }, [range, totals]);

  const valid = days.filter((d) => d.valid);
  const max = maxProp ?? Math.max(0, ...valid.map((d) => d.value));
  const levelOf = (v: number) =>
    v <= 0 || max <= 0 ? 0 : Math.min(levels - 1, Math.max(1, Math.ceil((v / max) * (levels - 1))));
  const byKey = new Map(days.map((d) => [d.key, d]));
  const dayInfo = (key: string): CalendarHeatmapDay | null => {
    const day = byKey.get(key);
    return day && day.valid ? { date: key, value: day.value, level: levelOf(day.value) } : null;
  };

  // A pale empty cell, then the accent from light to full; Prism-like looks walk cyan into violet.
  const levelColor = (level: number) => {
    if (level <= 0) {
      return look === "solid" ? "rgb(255 255 255 / 0.14)" : "color-mix(in oklab, var(--color-foreground) 8%, transparent)";
    }
    const t = (level - 1) / Math.max(1, levels - 2);
    const hue = slots ? `color-mix(in oklab, ${PRISM.violet} ${Math.round(t * 100)}%, ${PRISM.cyan})` : colors.main;
    return `color-mix(in oklab, ${hue} ${Math.round(30 + t * 62)}%, var(--color-card))`;
  };
  const levelFill = (level: number) =>
    look === "ticks" && level > 0 ? lookFill("ticks", levelColor(level)) : levelColor(level);

  // Selection, controlled or not.
  const [inner, setInner] = React.useState<string | null>(defaultValue);
  const selected = value !== undefined ? value : inner;
  const choose = (key: string) => {
    if (disabled || !dayInfo(key)) return;
    const next = key === selected ? null : key;
    if (value === undefined) setInner(next);
    onValueChange?.(next, next ? dayInfo(next) : null);
  };

  // One tab stop: the selected day, else the last real day.
  const fallback = valid.length ? valid[valid.length - 1]!.key : null;
  const [active, setActive] = React.useState<string | null>(null);
  const activeKey = active && dayInfo(active) ? active : selected && dayInfo(selected) ? selected : fallback;

  const [only, setOnly] = React.useState<number | null>(null);
  const [peek, setPeek] = React.useState<number | null>(null);
  const filter = peek ?? only;

  const [tip, setTip] = React.useState<{ key: string; x: number; y: number; below: boolean } | null>(null);
  const showTip = (key: string, node: HTMLElement) => {
    const root = rootRef.current;
    if (!root) return;
    const box = root.getBoundingClientRect();
    const rect = node.getBoundingClientRect();
    const half = Math.min(88, box.width / 2);
    const x = Math.min(box.width - half, Math.max(half, rect.left + rect.width / 2 - box.left));
    const below = rect.top - box.top < 56;
    setTip({ key, x, y: below ? rect.bottom - box.top : rect.top - box.top, below });
  };

  // Weeks share out the width they have, from 10 to 20 px a cell; past that the grid scrolls.
  const [cell, setCell] = React.useState(14);
  React.useEffect(() => {
    const node = rootRef.current;
    if (mode !== "weeks" || !node || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(([entry]) => {
      const width = entry?.contentRect.width ?? 0;
      const fit = Math.floor((width - LABEL_W - range.columns * GAP) / range.columns);
      setCell(Math.min(20, Math.max(10, fit)));
    });
    observer.observe(node);
    return () => observer.disconnect();
  }, [mode, range.columns]);

  React.useEffect(() => {
    const node = scrollRef.current;
    if (node) node.scrollLeft = node.scrollWidth;
  }, [mode, range.columns, cell]);

  React.useEffect(() => {
    if (!keyed.current || !activeKey) return;
    keyed.current = false;
    const node = cellRefs.current.get(activeKey);
    node?.focus({ preventScroll: true });
    node?.scrollIntoView?.({ block: "nearest", inline: "nearest" });
    if (node) showTip(activeKey, node);
    // showTip reads layout only.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeKey]);

  const onKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (!activeKey || disabled) return;
    const current = parseKey(activeKey)!;
    const weekly = mode === "weeks";
    const row = (current.getDay() - weekStartsOn + 7) % 7;
    let next: Date | null = null;
    switch (event.key) {
      case "ArrowUp":
        next = addDays(current, weekly ? -1 : -7);
        break;
      case "ArrowDown":
        next = addDays(current, weekly ? 1 : 7);
        break;
      case "ArrowLeft":
        next = addDays(current, weekly ? -7 : -1);
        break;
      case "ArrowRight":
        next = addDays(current, weekly ? 7 : 1);
        break;
      case "PageUp":
        next = new Date(current.getFullYear(), current.getMonth() - 1, current.getDate());
        break;
      case "PageDown":
        next = new Date(current.getFullYear(), current.getMonth() + 1, current.getDate());
        break;
      case "Home":
        next = event.ctrlKey || event.metaKey ? range.first : weekly ? addDays(range.gridStart, row) : weekStart(current, weekStartsOn);
        break;
      case "End":
        next = event.ctrlKey || event.metaKey
          ? range.last
          : weekly
            ? addDays(range.gridStart, (range.columns - 1) * 7 + row)
            : addDays(weekStart(current, weekStartsOn), 6);
        break;
      case "Enter":
      case " ":
        event.preventDefault();
        choose(activeKey);
        return;
      case "Escape":
        setTip(null);
        return;
      default:
        return;
    }
    event.preventDefault();
    keyed.current = true;
    setActive(toKey(clampDate(next, range.first, range.last)));
  };

  // Figures for the summary and the screen-reader label.
  const total = valid.reduce((sum, d) => sum + d.value, 0);
  const activeDays = valid.filter((d) => d.value > 0).length;
  let streak = 0;
  let run = 0;
  for (const d of valid) {
    run = d.value > 0 ? run + 1 : 0;
    streak = Math.max(streak, run);
  }
  const busiest = valid.reduce<(typeof valid)[number] | null>((best, d) => (d.value > (best?.value ?? 0) ? d : best), null);

  const weekTotals = Array.from({ length: range.columns }, (_, c) =>
    days.slice(c * 7, c * 7 + 7).reduce((sum, d) => sum + d.value, 0),
  );
  const weekMax = Math.max(1, ...weekTotals);

  // Level ranges for the legend, in whole units when the data is whole.
  const whole = valid.every((d) => Number.isInteger(d.value)) && Number.isInteger(max);
  const levelRange = (level: number) => {
    if (level === 0) return `no ${unit}`;
    const lo = ((level - 1) * max) / (levels - 1);
    const hi = (level * max) / (levels - 1);
    if (whole) {
      const a = Math.floor(lo) + 1;
      const b = Math.floor(hi);
      return a >= b ? `${fmtValue(b)} ${unit}` : `${fmtValue(a)} to ${fmtValue(b)} ${unit}`;
    }
    return `${fmtValue(lo)} to ${fmtValue(hi)} ${unit}`;
  };

  if (data.length === 0) {
    return (
      <div data-slot="calendar-heatmap" data-state="empty" className={cn("w-full", className)} style={style} {...props}>
        {typeof empty === "string" || empty == null ? <ChartEmpty title={(empty as string | undefined) ?? "No days logged yet"} /> : empty}
      </div>
    );
  }

  const periodName =
    mode === "month" ? monthLong.format(range.first) : `${fmtDate(range.first)} to ${fmtDate(range.last)}`;
  const label =
    ariaLabel ??
    `${periodName}: ${fmtValue(total)} ${unit} on ${number.format(activeDays)} of ${number.format(valid.length)} days.`;

  const cellLabel = (d: (typeof days)[number]) =>
    `${fmtDate(d.date)}, ${d.value > 0 ? `${fmtValue(d.value)} ${unit}` : `no ${unit}`}`;

  const cellProps = (d: (typeof days)[number]) => {
    const level = levelOf(d.value);
    const isSelected = selected === d.key;
    return {
      ref: (node: HTMLDivElement | null) => {
        if (node) cellRefs.current.set(d.key, node);
        else cellRefs.current.delete(d.key);
      },
      role: "gridcell",
      tabIndex: !disabled && d.key === activeKey ? 0 : -1,
      "aria-label": cellLabel(d),
      "aria-selected": isSelected,
      "aria-disabled": disabled || undefined,
      "data-slot": "calendar-heatmap-cell",
      "data-state": isSelected ? "selected" : undefined,
      "data-level": level,
      onPointerEnter: (event: React.PointerEvent<HTMLDivElement>) => showTip(d.key, event.currentTarget),
      onPointerLeave: () => setTip((t) => (t?.key === d.key && document.activeElement !== cellRefs.current.get(d.key) ? null : t)),
      onFocus: (event: React.FocusEvent<HTMLDivElement>) => {
        setActive(d.key);
        if (event.currentTarget.matches(":focus-visible")) showTip(d.key, event.currentTarget);
      },
      onBlur: () => setTip(null),
      onClick: (event: React.MouseEvent<HTMLDivElement>) => {
        if (disabled) return;
        setActive(d.key);
        choose(d.key);
        showTip(d.key, event.currentTarget);
      },
      level,
      isSelected,
      dim: filter !== null && level !== filter,
    };
  };

  const focusRing =
    "outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-solid focus-visible:outline-[color:var(--color-foreground)]";
  const selectedRing = "0 0 0 1.5px var(--color-card), 0 0 0 3px var(--color-foreground)";

  const tipDay = tip ? byKey.get(tip.key) : undefined;
  const tipInfo = tip ? dayInfo(tip.key) : null;

  // Month labels sit over the column that holds the 1st; the first column is named only with room.
  const monthMarks: { column: number; text: string }[] = [];
  if (mode === "weeks") {
    for (let c = 0; c < range.columns; c += 1) {
      const firstOfMonth = days.slice(c * 7, c * 7 + 7).find((d) => d.date.getDate() === 1);
      if (firstOfMonth) monthMarks.push({ column: c, text: monthShort.format(firstOfMonth.date) });
    }
    if (!monthMarks.length || monthMarks[0]!.column >= 3) monthMarks.unshift({ column: 0, text: monthShort.format(range.gridStart) });
  }

  const weekdayOf = (row: number) => weekdayShort.format(addDays(range.gridStart, row));

  return (
    <div
      ref={rootRef}
      data-slot="calendar-heatmap"
      data-mode={mode}
      data-state={disabled ? "disabled" : undefined}
      className={cn("relative grid w-full min-w-0 gap-3", disabled && "opacity-60", className)}
      style={style}
      {...props}
    >
      <style>{STYLE}</style>
      <p id={`${id}-keys`} className="sr-only">
        {mode === "weeks"
          ? "Up and down arrows move by day, left and right by week, Page Up and Page Down by month. Enter selects a day."
          : "Arrow keys move by day and week, Page Up and Page Down by month. Enter selects a day."}
      </p>

      {mode === "weeks" ? (
        <div ref={scrollRef} className="-mx-1 overflow-x-auto px-1 pb-1" onScroll={() => setTip(null)}>
          <div className="relative w-max">
            <div aria-hidden="true" className="relative mb-1.5 h-4 text-[11px] leading-4 text-muted-foreground" style={{ marginInlineStart: LABEL_W }}>
              {monthMarks.map((mark) => (
                <span key={`${mark.column}-${mark.text}`} className="absolute top-0 whitespace-nowrap" style={{ insetInlineStart: mark.column * (cell + GAP) }}>
                  {mark.text}
                </span>
              ))}
            </div>
            <div
              role="grid"
              aria-label={label}
              aria-describedby={`${id}-keys`}
              aria-disabled={disabled || undefined}
              onKeyDown={onKeyDown}
              className="grid"
              style={{ rowGap: GAP }}
            >
              {Array.from({ length: 7 }, (_, row) => (
                <div key={row} role="row" className="flex items-center" style={{ columnGap: GAP }}>
                  <span aria-hidden="true" className="shrink-0 text-[11px] leading-none text-muted-foreground" style={{ width: LABEL_W - GAP }}>
                    {row % 2 === 0 ? weekdayOf(row) : ""}
                  </span>
                  {Array.from({ length: range.columns }, (_, column) => {
                    const d = days[column * 7 + row]!;
                    if (!d.valid) {
                      return <div key={d.key} role="gridcell" aria-hidden="true" className="shrink-0" style={{ width: cell, height: cell }} />;
                    }
                    const { level, isSelected, dim, ...rest } = cellProps(d);
                    return (
                      <div
                        key={d.key}
                        {...rest}
                        className={cn("relative shrink-0 cursor-pointer rounded-md", focusRing, disabled && "cursor-default")}
                        style={{ width: cell, height: cell, boxShadow: isSelected ? selectedRing : undefined }}
                      >
                        <span
                          aria-hidden="true"
                          data-slot="calendar-heatmap-mark"
                          className="absolute inset-0 rounded-[inherit] transition-opacity duration-200"
                          style={{
                            background: levelFill(level),
                            opacity: dim ? 0.2 : 1,
                            animation: "calendar-heatmap-in 280ms cubic-bezier(0.2,0.8,0.2,1) both",
                            animationDelay: `${Math.round((column / range.columns) * 320 + row * 12)}ms`,
                          }}
                        />
                      </div>
                    );
                  })}
                </div>
              ))}
            </div>
            {showWeekTotals ? (
              <div aria-hidden="true" className="mt-2 flex h-5 items-end" style={{ columnGap: GAP, marginInlineStart: LABEL_W }}>
                {weekTotals.map((sum, column) => (
                  <span
                    key={column}
                    data-slot="calendar-heatmap-week"
                    className="block origin-bottom rounded-[2px]"
                    style={{
                      width: cell,
                      height: sum > 0 ? Math.max(2, (sum / weekMax) * 20) : 1,
                      background: sum > 0 ? (look === "ticks" ? lookFill("ticks", levelColor(levels - 2)) : levelColor(Math.max(1, levels - 2))) : levelColor(0),
                      animation: "calendar-heatmap-rise 360ms cubic-bezier(0.2,0.8,0.2,1) both",
                      animationDelay: `${Math.round((column / range.columns) * 320 + 120)}ms`,
                    }}
                  />
                ))}
              </div>
            ) : null}
          </div>
        </div>
      ) : (
        <div
          role="grid"
          aria-label={label}
          aria-describedby={`${id}-keys`}
          aria-disabled={disabled || undefined}
          onKeyDown={onKeyDown}
          className="mx-auto grid w-full max-w-[30rem] gap-1.5"
        >
          <div role="row" className="grid grid-cols-7 gap-1.5">
            {Array.from({ length: 7 }, (_, column) => (
              <span key={column} role="columnheader" className="text-center text-[11px] leading-4 font-medium text-muted-foreground">
                {weekdayOf(column)}
              </span>
            ))}
          </div>
          {Array.from({ length: range.columns }, (_, row) => (
            <div key={row} role="row" className="grid grid-cols-7 gap-1.5">
              {Array.from({ length: 7 }, (_, column) => {
                const d = days[row * 7 + column]!;
                const inMonth = d.date.getMonth() === range.first.getMonth();
                if (!d.valid) {
                  return (
                    <div key={d.key} role="gridcell" aria-hidden="true" className="relative aspect-square rounded-lg">
                      {inMonth ? (
                        <span className="absolute start-1.5 top-1 text-[11px] leading-4 text-muted-foreground tabular-nums">{d.date.getDate()}</span>
                      ) : null}
                    </div>
                  );
                }
                const { level, isSelected, dim, ...rest } = cellProps(d);
                const share = level / (levels - 1);
                return (
                  <div
                    key={d.key}
                    {...rest}
                    className={cn("relative aspect-square cursor-pointer overflow-hidden rounded-lg", focusRing, disabled && "cursor-default")}
                    style={{
                      background: look === "solid" ? "rgb(255 255 255 / 0.08)" : "color-mix(in oklab, var(--color-foreground) 4%, transparent)",
                      boxShadow: isSelected ? selectedRing : undefined,
                    }}
                  >
                    {level > 0 ? (
                      <span
                        aria-hidden="true"
                        data-slot="calendar-heatmap-mark"
                        className="absolute inset-x-1 bottom-1 origin-bottom rounded-md transition-opacity duration-200"
                        style={{
                          // The fill stops short of the day number, so the number never sits on colour.
                          height: `calc((100% - 24px) * ${share})`,
                          minHeight: 4,
                          background: levelFill(level),
                          opacity: dim ? 0.2 : 1,
                          animation: "calendar-heatmap-fill 380ms cubic-bezier(0.2,0.8,0.2,1) both",
                          animationDelay: `${d.date.getDate() * 12}ms`,
                        }}
                      />
                    ) : null}
                    <span aria-hidden="true" className={cn("absolute start-1.5 top-1 text-[11px] leading-4 font-medium tabular-nums", dim || level === 0 ? "text-muted-foreground" : "text-foreground")}>
                      {d.date.getDate()}
                    </span>
                  </div>
                );
              })}
            </div>
          ))}
        </div>
      )}

      {showLegend || showSummary ? (
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 text-xs text-muted-foreground">
          {showSummary ? (
            <p className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <span>
                <span className="font-semibold text-foreground tabular-nums">{fmtValue(total)}</span> {unit}
              </span>
              <span>
                <span className="font-semibold text-foreground tabular-nums">{number.format(activeDays)}</span> active days
              </span>
              <span>
                Longest run <span className="font-semibold text-foreground tabular-nums">{number.format(streak)}</span> {streak === 1 ? "day" : "days"}
              </span>
              {busiest ? (
                <span className="sr-only">
                  Busiest day {fmtDate(busiest.date)}, {fmtValue(busiest.value)} {unit}.
                </span>
              ) : null}
            </p>
          ) : null}
          {showLegend ? (
            <div role="group" aria-label="Show one level only" className="flex items-center" onPointerLeave={() => setPeek(null)}>
              <span aria-hidden="true" className="me-1">Less</span>
              {Array.from({ length: levels }, (_, level) => {
                const pressed = only === level;
                return (
                  <button
                    key={level}
                    type="button"
                    aria-pressed={pressed}
                    aria-label={`Only days with ${levelRange(level)}`}
                    disabled={disabled}
                    data-slot="calendar-heatmap-legend-item"
                    data-state={pressed ? "on" : "off"}
                    onClick={() => setOnly(pressed ? null : level)}
                    onPointerEnter={() => setPeek(level)}
                    onFocus={() => setPeek(null)}
                    className={cn("grid size-10 shrink-0 place-items-center rounded-md bg-transparent p-0 text-inherit hover:bg-[color-mix(in_oklab,var(--color-foreground)_6%,transparent)] disabled:pointer-events-none", focusRing, "focus-visible:outline-offset-0")}
                  >
                    <span
                      aria-hidden="true"
                      className="block size-3.5 rounded-md transition-transform duration-150"
                      style={{
                        background: levelFill(level),
                        boxShadow: pressed ? selectedRing : undefined,
                        transform: pressed ? "scale(1.15)" : undefined,
                      }}
                    />
                  </button>
                );
              })}
              <span aria-hidden="true" className="ms-1">More</span>
            </div>
          ) : null}
        </div>
      ) : null}

      <p className="sr-only" aria-live="polite">
        {only !== null ? `Showing only days with ${levelRange(only)}.` : ""}
      </p>

      {tip && tipDay ? (
        <div
          role="presentation"
          data-slot="calendar-heatmap-tooltip"
          className="pointer-events-none absolute z-30 grid gap-0.5 rounded-lg border border-[color-mix(in_oklab,var(--popover-foreground)_16%,transparent)] bg-popover px-3 py-2 text-xs whitespace-nowrap text-popover-foreground shadow-lg shadow-black/5"
          style={{
            ...popoverTokens,
            left: tip.x,
            top: tip.y,
            transform: tip.below ? "translate(-50%, 8px)" : "translate(-50%, calc(-100% - 8px))",
          }}
        >
          {renderTooltip && tipInfo ? (
            renderTooltip(tipInfo, tipDay.date)
          ) : (
            <>
              <span className="text-muted-foreground">{fmtDate(tipDay.date)}</span>
              <span className="flex items-center gap-1.5">
                <span aria-hidden="true" className="size-2 rounded-sm" style={{ background: levelColor(levelOf(tipDay.value)) }} />
                <span className="font-semibold tabular-nums">{tipDay.value > 0 ? fmtValue(tipDay.value) : "None"}</span>
                <span className="text-muted-foreground">{unit}</span>
              </span>
              {mode === "weeks" ? (
                <span className="text-muted-foreground">
                  Week total <span className="text-foreground tabular-nums">{fmtValue(weekTotals[Math.floor(tipDay.index / 7)] ?? 0)}</span>
                </span>
              ) : null}
            </>
          )}
        </div>
      ) : null}

      {name ? <input type="hidden" name={name} value={selected ?? ""} disabled={disabled} /> : null}
    </div>
  );
}

export { CalendarHeatmap };

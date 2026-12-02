"use client";

import * as React from "react";
import { IconChevronLeft, IconChevronRight } from "@tabler/icons-react";

import { cn } from "@/lib/utils";

import { useLookColors, useSlotColors, deepFill, lightInkOn, type ChartCardLook } from "./chart-card";

/**
 * neo/ui: tabs that switch between panels, in line, pill and enclosed styles. The indicator
 * slides to the picked tab, a softer one follows the mouse to the tab it would pick, and a row
 * too long for its box scrolls with faded edges. Keys follow the WAI-ARIA tabs pattern, and
 * panels mount the first time they are shown.
 */
export type TabsVariant = "line" | "pill" | "enclosed";

export interface TabsProps
  extends Omit<React.ComponentProps<"div">, "defaultValue" | "onChange" | "dir"> {
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  /** "line" draws a bar under the label, "pill" fills the tab, "enclosed" joins the tab to its panel. */
  variant?: TabsVariant;
  size?: "sm" | "md";
  /** "automatic" shows a panel as focus reaches its tab; "manual" waits for Enter or Space. */
  activation?: "automatic" | "manual";
  /** Mount a panel only once it has been shown. Defaults to on. */
  lazy?: boolean;
  /** Keep panels mounted (and hidden) after they are left, so their state survives. Defaults to on. */
  keepMounted?: boolean;
  /** Equal tabs that fill the row. Off sizes each tab to its label and scrolls when they overflow. */
  fullWidth?: boolean;
  /** Adds a hidden input so the picked tab submits with a form. */
  name?: string;
  /** The card look to follow. Defaults to vivid. */
  look?: ChartCardLook;
  /** Any CSS colour. Defaults to the first chart colour. */
  accent?: string;
}

export interface TabsListProps extends React.ComponentProps<"div"> {
  /** Classes for the scrolling row that holds the tabs. */
  listClassName?: string;
}

export interface TabsTriggerProps extends Omit<React.ComponentProps<"button">, "value"> {
  value: string;
  icon?: React.ReactNode;
  /** A small count after the label. */
  count?: number;
  /** Screen-reader words after the count, such as "open". */
  countLabel?: string;
}

export interface TabsContentProps extends React.ComponentProps<"div"> {
  value: string;
  /** Always mount this panel, even before it is shown. */
  forceMount?: boolean;
}

interface TabsContextValue {
  value: string;
  select: (value: string) => void;
  setDefault: (value: string) => void;
  variant: TabsVariant;
  size: "sm" | "md";
  activation: "automatic" | "manual";
  lazy: boolean;
  keepMounted: boolean;
  fullWidth: boolean;
  baseId: string;
  direction: number;
  visited: Set<string>;
  reduced: boolean;
}

const TabsContext = React.createContext<TabsContextValue | null>(null);

function useTabs(part: string) {
  const context = React.useContext(TabsContext);
  if (!context) throw new Error(`${part} must be inside <Tabs>`);
  return context;
}

const EASE = "cubic-bezier(0.32, 0.72, 0, 1)";
const slug = (value: string) => value.replace(/[^\w-]/g, "_");

function useTones(look: ChartCardLook, accent: string) {
  const colors = useLookColors(look, accent);
  const inColour = useSlotColors(look) || look !== "plain";
  const ground = look === "solid" ? `color-mix(in oklab, ${colors.accent} 50%, #0b1220)` : "var(--color-card)";
  const main = inColour ? colors.main : "var(--color-foreground)";
  // The pill carries the selected label, so Vivid and Ticks deepen it and set a light ink on it. The line underline stays soft.
  const deep = look === "vivid" || look === "ticks";
  const fill = deep ? deepFill(colors.main) : main;
  const ink = look === "solid" ? ground : deep ? lightInkOn(fill) : "var(--color-card)";
  const text = look === "vivid" ? colors.ink : "var(--color-foreground)";
  return {
    "--n-main": main,
    "--n-fill": fill,
    "--n-ink": ink,
    "--n-text": text,
    "--n-ground": ground,
    "--n-rule": "color-mix(in oklab, var(--color-foreground) 16%, transparent)",
    "--n-ghost": "color-mix(in oklab, var(--color-foreground) 8%, transparent)",
    "--n-quiet": `color-mix(in oklab, var(--color-foreground) 72%, ${ground})`,
    "--n-faint": `color-mix(in oklab, var(--color-foreground) 42%, ${ground})`,
  } as React.CSSProperties;
}

function useReducedMotion() {
  const [reduced, setReduced] = React.useState(false);
  React.useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReduced(query.matches);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);
  return reduced;
}

function Tabs({
  value: valueProp,
  defaultValue,
  onValueChange,
  variant = "line",
  size = "md",
  activation = "automatic",
  lazy = true,
  keepMounted = true,
  fullWidth = false,
  name,
  look = "vivid",
  accent = "var(--color-chart-1)",
  className,
  style,
  children,
  ...props
}: TabsProps) {
  const tones = useTones(look, accent);
  const reduced = useReducedMotion();
  const baseId = React.useId();
  const root = React.useRef<HTMLDivElement>(null);
  const [inner, setInner] = React.useState(defaultValue ?? "");
  const value = valueProp ?? inner;
  const [direction, setDirection] = React.useState(0);
  const visited = React.useRef(new Set<string>());
  if (value) visited.current.add(value);

  const select = React.useCallback(
    (next: string) => {
      if (next === value) return;
      const tabs = Array.from(root.current?.querySelectorAll<HTMLElement>("[role=tab]") ?? []);
      const from = tabs.findIndex((t) => t.dataset.value === value);
      const to = tabs.findIndex((t) => t.dataset.value === next);
      setDirection(from < 0 || to < 0 ? 0 : Math.sign(to - from));
      if (valueProp === undefined) setInner(next);
      onValueChange?.(next);
    },
    [value, valueProp, onValueChange],
  );

  // With no value given, the first tab that can be picked starts picked.
  const setDefault = React.useCallback(
    (first: string) => {
      if (valueProp === undefined && !inner) setInner(first);
    },
    [valueProp, inner],
  );

  const context = React.useMemo<TabsContextValue>(
    () => ({ value, select, setDefault, variant, size, activation, lazy, keepMounted, fullWidth, baseId, direction, visited: visited.current, reduced }),
    [value, select, setDefault, variant, size, activation, lazy, keepMounted, fullWidth, baseId, direction, reduced],
  );

  return (
    <TabsContext.Provider value={context}>
      <div
        ref={root}
        data-slot="tabs"
        data-variant={variant}
        {...props}
        style={{ ...tones, ...style }}
        className={cn("grid min-w-0 gap-3", variant === "enclosed" && "gap-0", className)}
      >
        {children}
        {name ? <input type="hidden" name={name} value={value} /> : null}
      </div>
    </TabsContext.Provider>
  );
}

interface Box {
  left: number;
  width: number;
  top: number;
  height: number;
}

function TabsList({ className, listClassName, children, onKeyDown, ...props }: TabsListProps) {
  const tabs = useTabs("TabsList");
  const { variant, value, reduced, fullWidth, size } = tabs;
  const scroller = React.useRef<HTMLDivElement>(null);
  const row = React.useRef<HTMLDivElement>(null);
  const [box, setBox] = React.useState<Box | null>(null);
  const [glide, setGlide] = React.useState(false);
  const [ghost, setGhost] = React.useState<{ box: Box; shown: boolean; slide: boolean } | null>(null);
  const [edges, setEdges] = React.useState({ start: false, end: false });

  const all = () => Array.from(row.current?.querySelectorAll<HTMLButtonElement>("[role=tab]") ?? []);
  const boxOf = React.useCallback(
    (tab: HTMLElement): Box => {
      // The line sits under the label; pill and enclosed cover the tab.
      const target = variant === "line" ? (tab.querySelector<HTMLElement>("[data-tab-label]") ?? tab) : tab;
      let left = target.offsetLeft;
      let top = target.offsetTop;
      if (target !== tab) {
        left += tab.offsetLeft;
        top += tab.offsetTop;
      }
      return { left, width: target.offsetWidth, top, height: target.offsetHeight };
    },
    [variant],
  );

  const measure = React.useCallback(() => {
    const active = all().find((t) => t.dataset.value === value);
    if (!active) {
      setBox(null);
    } else {
      const next = boxOf(active);
      setBox((prev) => (prev && prev.left === next.left && prev.width === next.width && prev.top === next.top && prev.height === next.height ? prev : next));
    }
    const node = scroller.current;
    if (node) {
      const left = Math.abs(node.scrollLeft);
      const room = node.scrollWidth - node.clientWidth;
      setEdges((prev) => {
        const next = { start: left > 2, end: left < room - 2 };
        return prev.start === next.start && prev.end === next.end ? prev : next;
      });
    }
  }, [value, boxOf]);

  // One Tab stop: the picked tab, or the first enabled one; and pick that one if nothing is picked.
  React.useLayoutEffect(() => {
    const list = all();
    const enabled = list.filter((t) => !t.disabled);
    const picked = enabled.find((t) => t.dataset.value === value);
    const stop = picked ?? enabled[0];
    list.forEach((t) => {
      t.tabIndex = t === stop ? 0 : -1;
    });
    if (!value && enabled[0]?.dataset.value) tabs.setDefault(enabled[0].dataset.value);
  });

  React.useLayoutEffect(measure, [measure, children, size, fullWidth]);

  React.useEffect(() => {
    const node = row.current;
    if (!node || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(() => measure());
    observer.observe(node);
    if (scroller.current) observer.observe(scroller.current);
    document.fonts?.ready.then(() => measure());
    return () => observer.disconnect();
  }, [measure]);

  React.useEffect(() => {
    if (!box || glide) return;
    const frame = requestAnimationFrame(() => setGlide(true));
    return () => cancelAnimationFrame(frame);
  }, [box, glide]);

  // Keep the picked tab in view, centred when the row scrolls.
  React.useEffect(() => {
    const node = scroller.current;
    const active = all().find((t) => t.dataset.value === value);
    if (!node || !active || node.scrollWidth <= node.clientWidth) return;
    const target = active.offsetLeft - (node.clientWidth - active.offsetWidth) / 2;
    node.scrollTo({ left: target, behavior: reduced || !glide ? "auto" : "smooth" });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);

  const nudge = (direction: 1 | -1) => {
    const node = scroller.current;
    if (!node) return;
    const rtl = getComputedStyle(node).direction === "rtl";
    node.scrollBy({ left: direction * (rtl ? -1 : 1) * node.clientWidth * 0.7, behavior: reduced ? "auto" : "smooth" });
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    onKeyDown?.(event);
    if (event.defaultPrevented) return;
    const enabled = all().filter((t) => !t.disabled);
    const at = enabled.indexOf(event.target as HTMLButtonElement);
    if (at < 0 || enabled.length === 0) return;
    const rtl = getComputedStyle(event.currentTarget).direction === "rtl";
    let next = -1;
    if (event.key === (rtl ? "ArrowLeft" : "ArrowRight")) next = (at + 1) % enabled.length;
    else if (event.key === (rtl ? "ArrowRight" : "ArrowLeft")) next = (at - 1 + enabled.length) % enabled.length;
    else if (event.key === "Home") next = 0;
    else if (event.key === "End") next = enabled.length - 1;
    else return;
    event.preventDefault();
    const target = enabled[next]!;
    target.focus();
    if (tabs.activation === "automatic" && target.dataset.value) tabs.select(target.dataset.value);
  };

  const onPointerOver = (event: React.PointerEvent<HTMLDivElement>) => {
    if (event.pointerType !== "mouse") return;
    const tab = (event.target as HTMLElement).closest<HTMLButtonElement>("[role=tab]");
    if (!tab || tab.disabled) return;
    const next = boxOf(tab);
    if (variant === "line") {
      // The hover mark on a line is the tab's own shape, not the label width.
      next.left = tab.offsetLeft;
      next.width = tab.offsetWidth;
      next.top = tab.offsetTop;
      next.height = tab.offsetHeight;
    }
    setGhost((prev) => ({ box: next, shown: true, slide: Boolean(prev?.shown) }));
  };

  const mask = `linear-gradient(to right, ${edges.start ? "transparent, #000 40px" : "#000"}, ${edges.end ? "#000 calc(100% - 40px), transparent" : "#000"})`;
  const motion = glide && !reduced;

  return (
    <div data-slot="tabs-list" data-variant={variant} className={cn("relative min-w-0", className)} {...props}>
      <div
        ref={scroller}
        onScroll={measure}
        style={edges.start || edges.end ? { maskImage: mask, WebkitMaskImage: mask } : undefined}
        className="-m-1 overflow-x-auto overscroll-x-contain p-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        <div
          ref={row}
          role="tablist"
          aria-orientation="horizontal"
          onKeyDown={handleKeyDown}
          onPointerOver={onPointerOver}
          onPointerLeave={() => setGhost((prev) => (prev ? { ...prev, shown: false, slide: false } : prev))}
          className={cn(
            "relative isolate flex",
            fullWidth ? "w-full" : "w-max min-w-full",
            variant === "line" && "gap-1 shadow-[inset_0_-1px_0_var(--n-rule)]",
            variant === "pill" && "gap-1",
            variant === "enclosed" && "gap-0.5 px-2 shadow-[inset_0_-1px_0_var(--n-rule)]",
            listClassName,
          )}
        >
          {ghost && variant !== "enclosed" ? (
            <span
              aria-hidden="true"
              data-slot="tabs-hover"
              className="pointer-events-none absolute -z-[2] bg-[var(--n-ghost)]"
              style={{
                left: ghost.box.left,
                width: ghost.box.width,
                top: variant === "line" ? ghost.box.top + 4 : ghost.box.top,
                height: variant === "line" ? ghost.box.height - 8 : ghost.box.height,
                borderRadius: variant === "pill" ? "var(--radius-pill, 4px)" : "var(--neo-radius-xl, 6px)",
                opacity: ghost.shown ? 1 : 0,
                transition: reduced ? "none" : [ghost.slide ? `left 220ms ${EASE}, width 220ms ${EASE}` : "", "opacity 160ms ease"].filter(Boolean).join(", "),
              }}
            />
          ) : null}
          {box ? (
            <span
              aria-hidden="true"
              data-slot="tabs-indicator"
              className={cn(
                "pointer-events-none absolute -z-[1]",
                variant === "line" && "bottom-0 h-[2.5px] rounded-full bg-[var(--n-main)]",
                variant === "pill" && "rounded-(--radius-pill) bg-[var(--n-fill)]",
                variant === "enclosed" && "rounded-t-xl border border-b-0 border-[var(--n-rule)] bg-[var(--n-ground)]",
              )}
              style={{
                left: box.left,
                width: box.width,
                ...(variant === "line" ? null : { top: box.top, height: variant === "enclosed" ? box.height + 1 : box.height }),
                transition: motion ? `left 280ms ${EASE}, width 280ms ${EASE}` : "none",
              }}
            />
          ) : null}
          {children}
        </div>
      </div>
      {(["start", "end"] as const).map((side) => (
        <button
          key={side}
          type="button"
          tabIndex={-1}
          aria-hidden="true"
          onClick={() => nudge(side === "start" ? -1 : 1)}
          className={cn(
            "absolute top-1/2 z-[2] grid size-7 -translate-y-1/2 cursor-pointer place-items-center rounded-full border border-[var(--n-rule)] bg-[var(--n-ground)] text-foreground shadow-sm",
            "before:absolute before:-inset-1.5 before:content-['']",
            !reduced && "transition-[opacity,scale] duration-150",
            side === "start" ? "start-0" : "end-0",
            edges[side] ? "scale-100 opacity-100" : "pointer-events-none scale-75 opacity-0",
          )}
        >
          {side === "start" ? <IconChevronLeft size={15} className="rtl:rotate-180" /> : <IconChevronRight size={15} className="rtl:rotate-180" />}
        </button>
      ))}
    </div>
  );
}

function TabsTrigger({ value, icon, count, countLabel, disabled, className, children, onClick, onKeyDown, ...props }: TabsTriggerProps) {
  const tabs = useTabs("TabsTrigger");
  const selected = tabs.value === value;
  const id = `${tabs.baseId}-tab-${slug(value)}`;
  const panel = `${tabs.baseId}-panel-${slug(value)}`;
  const { variant, size } = tabs;
  const pillOn = variant === "pill" && selected;

  return (
    <button
      id={id}
      type="button"
      role="tab"
      aria-selected={selected}
      aria-controls={panel}
      disabled={disabled}
      tabIndex={selected ? 0 : -1}
      data-value={value}
      data-slot="tabs-trigger"
      data-state={selected ? "active" : "inactive"}
      onClick={(event) => {
        onClick?.(event);
        if (!event.defaultPrevented) tabs.select(value);
      }}
      onKeyDown={(event) => {
        onKeyDown?.(event);
        if (tabs.activation === "manual" && (event.key === "Enter" || event.key === " ")) {
          event.preventDefault();
          tabs.select(value);
        }
      }}
      {...props}
      className={cn(
        "relative flex min-w-0 shrink-0 cursor-pointer items-center justify-center gap-1.5 font-medium whitespace-nowrap outline-none",
        "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-solid focus-visible:outline-[color:var(--n-main)]",
        "disabled:cursor-not-allowed disabled:text-[color:var(--n-faint)]",
        !tabs.reduced && "transition-colors duration-150",
        tabs.fullWidth && "flex-1",
        size === "sm" ? "h-8 px-3 text-[13px] before:absolute before:inset-x-0 before:-inset-y-1 before:content-['']" : "h-10 px-3.5 text-sm",
        variant === "pill" ? "rounded-(--radius-pill)" : variant === "enclosed" ? "rounded-t-xl" : "rounded-md",
        selected
          ? pillOn
            ? "text-[color:var(--n-ink)]"
            : "text-[color:var(--n-text)]"
          : "text-[color:var(--n-quiet)] enabled:hover:text-foreground",
        className,
      )}
    >
      <span data-tab-label="" className="flex h-full min-w-0 items-center gap-1.5">
        {icon ? (
          <span aria-hidden="true" className="grid shrink-0 place-items-center [&_svg]:size-4">
            {icon}
          </span>
        ) : null}
        <span className="min-w-0 truncate">{children}</span>
        {count != null ? (
          <span
            data-slot="tabs-count"
            className={cn(
              "shrink-0 rounded-(--radius-pill) px-1.5 py-0.5 text-[11px] font-semibold tabular-nums leading-none",
              pillOn ? "bg-[color-mix(in_oklab,var(--n-ink)_20%,transparent)]" : selected ? "bg-[color-mix(in_oklab,var(--n-main)_16%,transparent)]" : "bg-[var(--n-ghost)]",
            )}
          >
            {count.toLocaleString()}
            {countLabel ? <span className="sr-only"> {countLabel}</span> : null}
          </span>
        ) : null}
      </span>
    </button>
  );
}

function TabsContent({ value, forceMount = false, className, children, ...props }: TabsContentProps) {
  const tabs = useTabs("TabsContent");
  const active = tabs.value === value;
  const node = React.useRef<HTMLDivElement>(null);
  const shownBefore = React.useRef(false);
  const mounted = forceMount || active || (!tabs.lazy && tabs.keepMounted) || (tabs.keepMounted && tabs.visited.has(value));

  // A panel slides in a little from the side it was picked from.
  React.useLayoutEffect(() => {
    if (!active) return;
    const first = !shownBefore.current;
    shownBefore.current = true;
    if (first && tabs.direction === 0) return;
    if (tabs.reduced || !node.current?.animate) return;
    node.current.animate([{ opacity: 0, translate: `${tabs.direction * 14}px 0` }, { opacity: 1, translate: "0 0" }], { duration: 220, easing: EASE });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active]);

  return (
    <div
      ref={node}
      id={`${tabs.baseId}-panel-${slug(value)}`}
      role="tabpanel"
      aria-labelledby={`${tabs.baseId}-tab-${slug(value)}`}
      hidden={!active}
      tabIndex={0}
      data-slot="tabs-content"
      data-state={active ? "active" : "inactive"}
      {...props}
      className={cn(
        "min-w-0 rounded-md outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-solid focus-visible:outline-[color:var(--n-main)]",
        tabs.variant === "enclosed" && "rounded-t-none rounded-b-2xl border border-t-0 border-[var(--n-rule)] bg-[var(--n-ground)] p-4",
        className,
      )}
    >
      {mounted ? children : null}
    </div>
  );
}

export { Tabs, TabsContent, TabsList, TabsTrigger };

/** Adapted from dashboardcn (MIT), copyright 2026 dashboardcn contributors.
 * Source: https://github.com/NoahGdev/dashboardcn/tree/b1ffacbca0f7a0be60135c8665b9e8c267205c48
 *
 * MIT License
 *
 * Copyright (c) 2026 dashboardcn contributors
 *
 * Permission is hereby granted, free of charge, to any person obtaining a copy
 * of this software and associated documentation files (the "Software"), to deal
 * in the Software without restriction, including without limitation the rights
 * to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
 * copies of the Software, and to permit persons to whom the Software is
 * furnished to do so, subject to the following conditions:
 *
 * The above copyright notice and this permission notice shall be included in all
 * copies or substantial portions of the Software.
 *
 * THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
 * IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
 * FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
 * AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
 * LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
 * OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
 * SOFTWARE.
 *
 * ---
 *
 * Portions of this project are derived from shadcn/ui and shadcn/registry-template
 * (https://github.com/shadcn-ui/ui), Copyright (c) 2023 shadcn, licensed under the
 * MIT License. The notice above applies to those portions as well.
 */
"use client";

import * as React from "react";

import { cn } from "@/lib/utils";
import { Tabs, TabsList, TabsTrigger } from "./analytics-tabs";
import { deepFill, lightInkOn } from "./chart-card";

export interface PeriodOption {
  value: string;
  label: string;
}

export const defaultPeriods: PeriodOption[] = [
  { value: "week", label: "Week" },
  { value: "month", label: "Month" },
  { value: "year", label: "Year" },
];

export interface PeriodTabsProps extends Omit<
  React.ComponentProps<typeof Tabs>,
  "children"
> {
  options?: PeriodOption[];
  size?: "sm" | "default";
  /**
   * Slide a single pill between tabs instead of swapping backgrounds. On by default (neo/ui),
   * with the theme's switch motion: 260 ms on the standard curve in Ink.
   */
  animated?: boolean;
  /**
   * Id of the element this switch updates, such as the chart. The tabs have no
   * panels of their own, so without it they point at nothing.
   */
  controls?: string;
  /**
   * neo/ui: "segmented" is the small switch used in card headers. "scale" lays the periods along
   * a line with a knob that travels between stops, and takes the full width of its parent.
   */
  variant?: "segmented" | "scale";
  /** neo/ui: Any CSS colour for the knob, or for a filled pill on the segmented switch. */
  accent?: string;
  /** neo/ui: The text on that filled pill. Defaults to black or white, whichever reads. */
  ink?: string;
}

interface IndicatorRect {
  left: number;
  top: number;
  width: number;
  height: number;
}

// The raised pill shared by the static active tab and the sliding indicator.
const pill =
  "bg-card shadow-[0_1px_2px_rgb(0_0_0/0.08),0_0_0_1px_rgb(0_0_0/0.04)] dark:bg-foreground/10 dark:shadow-[inset_0_1px_0_rgb(255_255_255/0.07),0_1px_2px_rgb(0_0_0/0.5),0_6px_18px_-10px_color-mix(in_oklab,var(--color-primary)_70%,transparent)]";

/** Small segmented control for switching a chart's time range. */
function PeriodTabs({
  options = defaultPeriods,
  size = "sm",
  animated = true,
  controls,
  variant = "segmented",
  accent,
  ink,
  className,
  style,
  value,
  defaultValue,
  onValueChange,
  ...props
}: PeriodTabsProps) {
  const listRef = React.useRef<HTMLDivElement>(null);
  const [internalValue, setInternalValue] = React.useState(
    defaultValue ?? options[0]?.value,
  );
  const active = value ?? internalValue;
  const [rect, setRect] = React.useState<IndicatorRect | null>(null);
  // The first placement snaps into place; later changes glide.
  const [glide, setGlide] = React.useState(false);

  const measure = React.useCallback(() => {
    const list = listRef.current;
    if (!list) return;
    const trigger = list.querySelector<HTMLElement>('[data-state="active"]');
    if (!trigger) return;
    const next = {
      left: trigger.offsetLeft,
      top: trigger.offsetTop,
      width: trigger.offsetWidth,
      height: trigger.offsetHeight,
    };
    setRect((current) =>
      current &&
      current.left === next.left &&
      current.top === next.top &&
      current.width === next.width &&
      current.height === next.height
        ? current
        : next,
    );
  }, []);

  const scale = variant === "scale";
  const tracked = animated || scale;

  React.useLayoutEffect(() => {
    if (!tracked) return;
    measure();
  }, [tracked, active, options, size, measure]);

  React.useEffect(() => {
    if (!tracked || !listRef.current) return;
    const observer = new ResizeObserver(measure);
    observer.observe(listRef.current);
    const frame = requestAnimationFrame(() => setGlide(true));
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [tracked, measure]);

  const colorVars = {
    // The accent stays as is for the stop line and dots; the active tab fill is its deep version with a light ink.
    ...(accent ? { "--period-accent": accent, "--period-fill": deepFill(accent), "--period-ink": lightInkOn(deepFill(accent)) } : null),
    ...(ink ? { "--period-ink": ink } : null),
    ...style,
  } as React.CSSProperties;
  const glideClass =
    glide &&
    "transition-[translate,width,height] duration-[var(--neo-duration-slow,260ms)] ease-[var(--neo-ease-standard,cubic-bezier(0.2,0,0,1))] motion-reduce:transition-none";

  if (scale) {
    // Half a stop in from each end, where the first and last knob positions sit.
    const inset = `${50 / Math.max(options.length, 1)}%`;
    const knob = rect ? rect.left + rect.width / 2 : null;
    return (
      <Tabs
        data-slot="period-tabs"
        data-variant="scale"
        className={cn(
          "w-full [--period-accent:var(--color-primary)]",
          className,
        )}
        style={colorVars}
        value={value}
        defaultValue={defaultValue ?? options[0]?.value}
        onValueChange={(next) => {
          setInternalValue(next);
          onValueChange?.(next);
        }}
        {...props}
      >
        <div ref={listRef}>
          <TabsList className="relative isolate flex h-auto w-full items-stretch justify-between gap-0 rounded-none bg-transparent p-0 group-data-[orientation=horizontal]/tabs:h-auto">
            <span
              aria-hidden="true"
              className="pointer-events-none absolute top-[11px] -z-10 h-0.5 rounded-full bg-[color-mix(in_oklab,var(--color-foreground)_18%,transparent)]"
              style={{ left: inset, right: inset }}
            />
            {knob !== null ? (
              <>
                <span
                  aria-hidden="true"
                  data-slot="period-tabs-fill"
                  className={cn(
                    "pointer-events-none absolute top-[11px] -z-10 h-0.5 rounded-full bg-(--period-accent)",
                    glide &&
                      "transition-[width] duration-[var(--neo-duration-slow,260ms)] ease-[var(--neo-ease-standard,cubic-bezier(0.2,0,0,1))] motion-reduce:transition-none",
                  )}
                  style={{ left: inset, width: `calc(${knob}px - ${inset})` }}
                />
                <span
                  aria-hidden="true"
                  data-slot="period-tabs-indicator"
                  className={cn(
                    "pointer-events-none absolute top-1 left-0 z-10 size-4 -ml-2 rounded-full bg-(--period-accent)",
                    glideClass,
                  )}
                  style={{ translate: `${knob}px 0` }}
                />
              </>
            ) : null}
            {options.map((option) => (
              <TabsTrigger
                key={option.value}
                value={option.value}
                aria-controls={controls}
                className="group/stop h-auto min-h-11 min-w-0 flex-1 flex-col justify-start gap-1 rounded-xl bg-transparent px-1 pt-1 pb-1.5 text-xs font-medium text-muted-foreground tabular-nums shadow-none transition-colors duration-150 outline-none hover:text-foreground focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-(--period-accent) motion-reduce:transition-none data-[state=active]:bg-transparent data-[state=active]:font-semibold data-[state=active]:text-foreground data-[state=active]:shadow-none dark:data-[state=active]:bg-transparent"
              >
                <span
                  aria-hidden="true"
                  className="flex size-4 items-center justify-center"
                >
                  <span className="size-2 rounded-full bg-[color-mix(in_oklab,var(--color-foreground)_30%,transparent)]" />
                </span>
                {option.label}
              </TabsTrigger>
            ))}
          </TabsList>
        </div>
      </Tabs>
    );
  }

  return (
    <Tabs
      data-slot="period-tabs"
      className={cn(
        "w-fit",
        className,
      )}
      style={colorVars}
      value={value}
      defaultValue={defaultValue ?? options[0]?.value}
      onValueChange={(next) => {
        setInternalValue(next);
        onValueChange?.(next);
      }}
      {...props}
    >
      <div ref={listRef}>
        <TabsList
          data-animated={animated || undefined}
          className={cn(
            "relative isolate h-9 gap-0.5 rounded-xl bg-muted/60 p-1 text-muted-foreground shadow-[inset_0_0_0_1px_color-mix(in_oklab,var(--color-border)_70%,transparent)] dark:bg-muted/40",
            size === "sm" &&
              "h-8 rounded-xl p-1 group-data-[orientation=horizontal]/tabs:h-8",
          )}
        >
          {animated && rect ? (
            <span
              aria-hidden
              data-slot="period-tabs-indicator"
              className={cn(
                "absolute top-0 left-0",
                accent ? "z-0" : "pointer-events-none -z-10",
                size === "sm" ? "rounded-md" : "rounded-lg",
                accent ? "bg-(--period-fill)" : pill,
                glideClass,
              )}
              style={{
                width: rect.width,
                height: rect.height,
                translate: `${rect.left}px ${rect.top}px`,
              }}
            />
          ) : null}
          {options.map((option) => (
            <TabsTrigger
              key={option.value}
              value={option.value}
              // neo/ui: Radix points each tab at a panel this control never renders.
              aria-controls={controls}
              className={cn(
                "h-7 rounded-lg border-0 px-3 text-[13px] font-medium text-muted-foreground tabular-nums transition-[color,background-color,box-shadow] duration-150 hover:text-foreground focus-visible:outline-0 focus-visible:ring-2 focus-visible:ring-primary/30 motion-reduce:transition-none data-[state=active]:text-foreground",
                size === "sm" && "h-6 rounded-md px-2.5 text-xs",
                accent && "relative z-[1] data-[state=active]:text-(--period-ink) hover:data-[state=active]:text-(--period-ink) dark:data-[state=active]:text-(--period-ink)",
                accent && !animated && "data-[state=active]:bg-(--period-fill) data-[state=active]:shadow-none dark:data-[state=active]:bg-(--period-fill) dark:data-[state=active]:shadow-none",
                animated
                  ? "data-[state=active]:bg-transparent data-[state=active]:shadow-none group-data-[variant=default]/tabs-list:data-[state=active]:shadow-none dark:data-[state=active]:border-transparent dark:data-[state=active]:bg-transparent"
                  : cn(
                      "data-[state=active]:bg-card data-[state=active]:shadow-[0_1px_2px_rgb(0_0_0/0.08),0_0_0_1px_rgb(0_0_0/0.04)]",
                      "dark:data-[state=active]:border-transparent dark:data-[state=active]:bg-foreground/10 dark:data-[state=active]:shadow-[inset_0_1px_0_rgb(255_255_255/0.07),0_1px_2px_rgb(0_0_0/0.5),0_6px_18px_-10px_color-mix(in_oklab,var(--color-primary)_70%,transparent)]",
                    ),
              )}
            >
              {option.label}
            </TabsTrigger>
          ))}
        </TabsList>
      </div>
    </Tabs>
  );
}

export { PeriodTabs };

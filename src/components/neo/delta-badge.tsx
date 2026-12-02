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
import * as React from "react";
import {
  IconArrowDownRight as ArrowDownRight,
  IconArrowUpRight as ArrowUpRight,
  IconMinus as Minus,
} from "@tabler/icons-react";

import { cn } from "@/lib/utils";
import { formatDelta } from "./metric-format";

export type DeltaDirection = "up" | "down" | "flat";

export function getDeltaDirection(delta: number | undefined): DeltaDirection {
  if (delta === undefined || delta === 0 || !Number.isFinite(delta))
    return "flat";
  return delta > 0 ? "up" : "down";
}

const directionIcon: Record<DeltaDirection, React.ElementType> = {
  up: ArrowUpRight,
  down: ArrowDownRight,
  flat: Minus,
};

type Tone = "positive" | "negative" | "neutral";

const toneText: Record<Tone, string> = {
  positive: "text-emerald-700 dark:text-emerald-400",
  negative: "text-rose-700 dark:text-rose-400",
  neutral: "text-muted-foreground",
};

const toneSoft: Record<Tone, string> = {
  positive: "bg-emerald-500/10 dark:bg-emerald-400/10",
  negative: "bg-rose-500/10 dark:bg-rose-400/10",
  neutral: "bg-muted dark:bg-muted/70",
};

const toneOutline: Record<Tone, string> = {
  positive:
    "bg-emerald-500/[0.06] ring-emerald-600/20 dark:bg-emerald-400/[0.07] dark:ring-emerald-400/25",
  negative:
    "bg-rose-500/[0.06] ring-rose-600/20 dark:bg-rose-400/[0.07] dark:ring-rose-400/25",
  neutral: "bg-muted/40 ring-border",
};

// A filled pill. On the Solid card look, ChartCard turns every badge into a white pill instead.
const toneSolid: Record<Tone, string> = {
  positive: "bg-emerald-700 text-white dark:bg-emerald-400 dark:text-emerald-950",
  negative: "bg-rose-700 text-white dark:bg-rose-400 dark:text-rose-950",
  neutral: "bg-muted-foreground text-card",
};

/** How much of the full length a change takes, from 0 to 1. */
function reach(delta: number, scale: number) {
  if (!Number.isFinite(delta) || scale <= 0) return 0;
  return Math.min(Math.abs(delta) / scale, 1);
}

/** The change drawn as a line from the old level to the new one, steeper when it is bigger. */
function SlopeMark({ delta, scale }: { delta: number; scale: number }) {
  const rise = reach(delta, scale) * 5 * Math.sign(delta || 0);
  const start = 7 + rise;
  const end = 7 - rise;
  return (
    <svg
      data-slot="delta-badge-icon"
      viewBox="0 0 22 14"
      className="h-3.5 w-[1.375rem] shrink-0"
      fill="none"
      aria-hidden="true"
    >
      <line x1="3" y1={start} x2="18" y2={end} stroke="currentColor" strokeWidth="1.75" />
      <circle cx="3" cy={start} r="1.75" fill="currentColor" opacity="0.55" />
      <circle cx="18" cy={end} r="2.75" fill="currentColor" />
    </svg>
  );
}

/** A centred rail: a fall reaches left and a rise reaches right, by how far it moved. */
function RailMark({ delta, scale }: { delta: number; scale: number }) {
  const length = delta === 0 ? 0 : Math.max(reach(delta, scale) * 50, 7);
  return (
    <span
      data-slot="delta-badge-rail"
      aria-hidden="true"
      className="relative h-2 w-full min-w-12 flex-1 rounded-full bg-current/15"
    >
      <span
        className="absolute inset-y-0 rounded-full bg-current transition-[width] duration-500 ease-out motion-safe:starting:w-0 motion-reduce:transition-none"
        style={{
          width: `${length}%`,
          ...(delta < 0 ? { right: "50%" } : { left: "50%" }),
        }}
      />
      <span className="absolute -inset-y-1 left-1/2 w-0.5 -translate-x-1/2 rounded-full bg-current" />
    </span>
  );
}

export interface DeltaBadgeProps extends React.ComponentProps<"span"> {
  /** Fractional change, e.g. 0.124 for +12.4%. */
  delta: number;
  /** Treat a decrease as good and an increase as bad (churn, latency, errors). */
  invert?: boolean;
  /**
   * "solid" fills the pill with the tone. "slope" draws the change as a small line, steeper when
   * it is bigger. "rail" draws it on a centred rail that fills to the left for a fall and to the
   * right for a rise. The others set the arrow and figure on an outline, a tint or nothing.
   */
  variant?: "outline" | "soft" | "text" | "solid" | "slope" | "rail";
  showIcon?: boolean;
  /** The size of change that fills a slope or a rail. Defaults to 0.25, a 25% change. */
  scale?: number;
}

/** A change chip: the arrow shows direction, the color shows whether it helps. */
function DeltaBadge({
  delta,
  invert = false,
  variant = "outline",
  showIcon = true,
  scale = 0.25,
  className,
  children,
  ...props
}: DeltaBadgeProps) {
  const direction = getDeltaDirection(delta);
  const positive =
    direction === "flat" ? null : (direction === "up") !== invert;
  const tone: Tone =
    positive === true
      ? "positive"
      : positive === false
        ? "negative"
        : "neutral";
  const Icon = directionIcon[direction];
  const pill = variant !== "text" && variant !== "rail";
  const figure = (
    <>
      {variant === "slope" && showIcon ? (
        <SlopeMark delta={delta} scale={scale} />
      ) : showIcon ? (
        <Icon
          data-slot="delta-badge-icon"
          className="size-3 shrink-0"
          stroke={2.5}
          aria-hidden="true"
        />
      ) : null}
      {children ?? formatDelta(delta)}
    </>
  );

  return (
    <span
      data-slot="delta-badge"
      data-direction={direction}
      data-positive={positive}
      data-variant={variant}
      className={cn(
        "inline-flex shrink-0 items-center gap-0.5 text-xs leading-none font-medium tracking-[-0.01em] whitespace-nowrap tabular-nums",
        pill && "h-5 rounded-(--radius-pill)",
        pill && (showIcon ? "pr-1.5 pl-1" : "px-1.5"),
        variant === "outline" && ["ring-1 ring-inset", toneOutline[tone]],
        (variant === "soft" || variant === "slope") && toneSoft[tone],
        variant === "solid" ? toneSolid[tone] : toneText[tone],
        variant === "rail" && "gap-2",
        variant === "slope" && "gap-1",
        className,
      )}
      {...props}
    >
      {variant === "rail" ? (
        <>
          <RailMark delta={delta} scale={scale} />
          {/* A fixed width, so rails stacked in a list keep their centres level. */}
          <span className="inline-flex min-w-[4.25rem] items-center justify-end gap-0.5">
            {figure}
          </span>
        </>
      ) : (
        figure
      )}
    </span>
  );
}

export { DeltaBadge };

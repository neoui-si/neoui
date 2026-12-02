"use client";

import * as React from "react";
import type { ChartCardLook } from "@/components/neo/chart-card";
import type { DiagramCorners, DiagramDirection } from "@/components/neo/diagram-stage";
import { PeriodTabs } from "@/components/neo/period-tabs";
import { LookDemo } from "./_look-demo";

const directions: { value: DiagramDirection; label: string }[] = [
  { value: "ltr", label: "Left to right" },
  { value: "rtl", label: "Right to left" },
  { value: "ttb", label: "Top to bottom" },
  { value: "btt", label: "Bottom to top" },
];

export interface DiagramChoices {
  look: ChartCardLook;
  direction: DiagramDirection;
  corners: DiagramCorners;
  /** How many nodes the visitor has asked for. */
  count: number;
}

/** A diagram with switches for its direction, its corners and how many nodes it has, then the card look. */
export function DiagramDemo({
  start = 0,
  min = 1,
  max,
  noun = "node",
  turns = true,
  firstDirection = "ltr",
  children,
}: {
  start?: number;
  min?: number;
  /** Leave out for a diagram with nothing to add. */
  max?: number;
  noun?: string;
  firstDirection?: DiagramDirection;
  /** False for a shape with no direction, such as a ring. */
  turns?: boolean;
  children: (choices: DiagramChoices) => React.ReactNode;
}) {
  const [direction, setDirection] = React.useState<DiagramDirection>(firstDirection);
  const [corners, setCorners] = React.useState<DiagramCorners>("rounded");
  const [count, setCount] = React.useState(start);
  const stepper =
    "inline-flex h-8 cursor-pointer items-center rounded-md border border-border bg-card px-2.5 text-xs font-medium text-foreground hover:bg-muted aria-disabled:cursor-not-allowed aria-disabled:text-muted-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-solid focus-visible:outline-ring";
  return (
    <div className="grid w-full max-w-4xl gap-3 [&>*]:min-w-0">
      {turns ? (
        <div data-slot="demo-controls" className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1.5 text-xs text-muted-foreground">
          <span>Direction</span>
          <div className="max-w-full min-w-0 overflow-x-auto">
            <PeriodTabs aria-label="Direction" options={directions} value={direction} onValueChange={(v) => setDirection(v as DiagramDirection)} />
          </div>
        </div>
      ) : null}
      <div data-slot="demo-controls" className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1.5 text-xs text-muted-foreground">
        <span>Corners</span>
        <PeriodTabs
          aria-label="Corners"
          options={[
            { value: "rounded", label: "Rounded" },
            { value: "sharp", label: "Sharp" },
          ]}
          value={corners}
          onValueChange={(v) => setCorners(v as DiagramCorners)}
        />
        {max === undefined ? null : (
          <>
            <span className="ml-1">{`${count} ${noun}${count === 1 ? "" : "s"}`}</span>
            <button type="button" className={stepper} aria-disabled={count >= max} onClick={() => count < max && setCount(count + 1)}>
              {`Add ${noun}`}
            </button>
            <button type="button" className={stepper} aria-disabled={count <= min} onClick={() => count > min && setCount(count - 1)}>
              {`Remove ${noun}`}
            </button>
          </>
        )}
      </div>
      <LookDemo initial="prism" wide>
        {(look) => <React.Fragment key={`${direction}-${count}`}>{children({ look, direction, corners, count })}</React.Fragment>}
      </LookDemo>
    </div>
  );
}

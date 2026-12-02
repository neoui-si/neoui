"use client";

import * as React from "react";

import { cn } from "@/lib/utils";

/**
 * neo/ui: the frame the form parts share: a visible label tied to the control, and helper or
 * error text under it that the control points to with aria-describedby. Each part renders its
 * control through `children`, which receives the ids and the invalid flag.
 */
export interface FieldFrameProps {
  label: React.ReactNode;
  /** Helper text, or the error when `invalid`. */
  description?: React.ReactNode;
  invalid?: boolean;
  /** Hide the label visually but keep it for screen readers. */
  hideLabel?: boolean;
  id?: string;
  className?: string;
  children: (ids: { controlId: string; labelId: string; descriptionId?: string; invalid: boolean }) => React.ReactNode;
}

export function FieldFrame({ label, description, invalid = false, hideLabel = false, id, className, children }: FieldFrameProps) {
  const auto = React.useId();
  const controlId = id ?? `${auto}-control`;
  const labelId = `${auto}-label`;
  const descriptionId = description ? `${auto}-description` : undefined;
  return (
    <div data-slot="field" className={cn("grid min-w-0 gap-1.5", className)}>
      <label id={labelId} htmlFor={controlId} className={cn("w-fit text-xs font-medium text-foreground", hideLabel && "sr-only")}>
        {label}
      </label>
      {children({ controlId, labelId, descriptionId, invalid })}
      {description ? (
        <p id={descriptionId} className={cn("m-0 text-xs", invalid ? "text-destructive" : "text-muted-foreground")}>
          {description}
        </p>
      ) : null}
    </div>
  );
}

/** Classes for the bordered box a field draws around its control. */
export const fieldBoxClass =
  "flex h-9 w-full min-w-0 items-center rounded-md border border-input bg-card text-sm text-foreground transition-colors focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-ring data-[invalid]:border-destructive data-[disabled]:opacity-60";

/** Classes for a popover panel opened from a field. */
export const fieldPanelClass =
  "z-50 rounded-lg border border-border bg-popover p-1.5 text-sm text-popover-foreground shadow-[0_12px_32px_-12px_rgb(16_24_40/0.28)] outline-none";

/** Classes for one row in a field's list of options. */
export const fieldOptionClass =
  "flex w-full cursor-default items-center gap-2 rounded-md px-2 py-1.5 text-start text-sm outline-none select-none data-[active]:bg-muted data-[disabled]:opacity-50 aria-selected:font-medium";

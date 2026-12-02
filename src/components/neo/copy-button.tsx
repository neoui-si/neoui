"use client";

import * as React from "react";
import { IconAlertTriangle, IconCheck, IconCopy } from "@tabler/icons-react";

import { cn } from "@/lib/utils";

import { useLookColors, useSlotColors, type ChartCardLook } from "./chart-card";

/**
 * neo/ui: copies a value and says so. The tick draws itself in place of the icon, and if the
 * browser refuses the clipboard the button says that too, instead of pretending it worked.
 */
export interface CopyButtonProps extends Omit<React.ComponentProps<"button">, "value" | "onCopy" | "children"> {
  value: string;
  /** Visible text. Leave it out for an icon button, and pass aria-label. */
  label?: React.ReactNode;
  copiedLabel?: React.ReactNode;
  onCopied?: (value: string) => void;
  /** How long the copied state shows, in ms. Defaults to 1600. */
  resetAfter?: number;
  /** The card look to follow. Defaults to vivid. */
  look?: ChartCardLook;
  /** Any CSS colour. Defaults to the first chart colour. */
  accent?: string;
}

function useTones(look: ChartCardLook, accent: string) {
  const colors = useLookColors(look, accent);
  const inColour = useSlotColors(look) || look !== "plain";
  // Solid's card is transparent, so the button needs its own fill to sit on.
  const ground = look === "solid" ? `color-mix(in oklab, ${colors.accent} 50%, #0b1220)` : "var(--color-card)";
  return {
    "--n-main": inColour ? colors.main : "var(--color-foreground)",
    "--n-ground": ground,
    "--n-hover": `color-mix(in oklab, ${ground} 92%, var(--color-foreground))`,
    "--n-line": "color-mix(in oklab, var(--color-foreground) 28%, transparent)",
  } as React.CSSProperties;
}

async function writeText(value: string) {
  try {
    await navigator.clipboard.writeText(value);
    return true;
  } catch {
    const area = document.createElement("textarea");
    area.value = value;
    area.style.position = "fixed";
    area.style.opacity = "0";
    document.body.appendChild(area);
    area.select();
    let ok = false;
    try {
      ok = document.execCommand("copy");
    } catch {
      ok = false;
    }
    area.remove();
    return ok;
  }
}

function CopyButton({
  value,
  label,
  copiedLabel = "Copied",
  onCopied,
  resetAfter = 1600,
  look = "vivid",
  accent = "var(--color-chart-1)",
  className,
  style,
  ...props
}: CopyButtonProps) {
  const tones = useTones(look, accent);
  const [state, setState] = React.useState<"idle" | "copied" | "failed">("idle");
  const timer = React.useRef<number | undefined>(undefined);
  React.useEffect(() => () => window.clearTimeout(timer.current), []);

  const copy = async () => {
    const ok = await writeText(value);
    setState(ok ? "copied" : "failed");
    if (ok) onCopied?.(value);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setState("idle"), resetAfter);
  };

  return (
    <button
      type="button"
      data-slot="copy-button"
      data-state={state}
      onClick={copy}
      {...props}
      style={{ ...tones, ...style }}
      className={cn(
        "inline-flex h-8 min-w-8 items-center justify-center gap-1.5 rounded-md border border-[var(--n-line)] bg-[var(--n-ground)] px-2 text-xs font-medium text-foreground outline-none transition-colors hover:bg-[var(--n-hover)] data-[state=copied]:border-[var(--n-main)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-solid focus-visible:outline-[color:var(--n-main)] motion-reduce:transition-none",
        className,
      )}
    >
      <span aria-hidden="true" className="relative grid size-3.5 place-items-center">
        <IconCopy size={14} className={cn("absolute transition-[opacity,scale] duration-150 motion-reduce:transition-none", state === "idle" ? "scale-100 opacity-100" : "scale-75 opacity-0")} />
        <IconCheck size={14} stroke={2.4} className={cn("absolute text-[var(--n-main)] transition-[opacity,scale] duration-150 motion-reduce:transition-none", state === "copied" ? "scale-100 opacity-100" : "scale-75 opacity-0")} />
        <IconAlertTriangle size={14} className={cn("absolute text-foreground transition-[opacity,scale] duration-150 motion-reduce:transition-none", state === "failed" ? "scale-100 opacity-100" : "scale-75 opacity-0")} />
      </span>
      {label != null ? (
        <span className="inline-grid">
          <span className={cn("col-start-1 row-start-1", state !== "idle" && "invisible")}>{label}</span>
          <span aria-hidden={state !== "copied"} className={cn("col-start-1 row-start-1", state !== "copied" && "invisible")}>{copiedLabel}</span>
          <span aria-hidden={state !== "failed"} className={cn("col-start-1 row-start-1", state !== "failed" && "invisible")}>Press ⌘C</span>
        </span>
      ) : null}
      <span className="sr-only" role="status">
        {state === "copied" ? "Copied to clipboard" : state === "failed" ? "Could not copy. Select the text and copy it yourself." : ""}
      </span>
    </button>
  );
}

export { CopyButton };

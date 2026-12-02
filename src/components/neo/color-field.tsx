"use client";

import * as React from "react";
import * as PopoverPrimitive from "@radix-ui/react-popover";
import { IconCheck } from "@tabler/icons-react";

import { cn } from "@/lib/utils";
import { FieldFrame, fieldBoxClass, fieldPanelClass } from "./form-field";

/**
 * neo/ui: a colour for brand, label and theme settings, written for neo. The field takes a hex code typed or pasted; the swatch opens a panel with a
 * saturation and brightness area, a hue slider and named presets, all usable from the keyboard.
 * The panel reads out the contrast of text on the colour, so a pick that fails 4.5:1 says so.
 */
export interface ColorPreset {
  name: string;
  value: string;
}

export interface ColorFieldProps {
  label: string;
  /** "#rrggbb". */
  value: string;
  onValueChange: (value: string) => void;
  presets?: ColorPreset[];
  /** Text colour to check the pick against. Defaults to white. */
  contrastWith?: string;
  description?: React.ReactNode;
  invalid?: boolean;
  disabled?: boolean;
  /** Hide the label visually but keep it for screen readers. */
  hideLabel?: boolean;
  /** Show the swatch button alone, without the hex box, e.g. at the end of a row of swatches. */
  swatchOnly?: boolean;
  /** Classes for the swatch button. */
  swatchClassName?: string;
  className?: string;
}

type Hsv = { h: number; s: number; v: number };

function hexToRgb(hex: string) {
  const m = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(hex.trim());
  if (!m) return null;
  const full = m[1]!.length === 3 ? [...m[1]!].map((c) => c + c).join("") : m[1]!;
  return [0, 2, 4].map((i) => parseInt(full.slice(i, i + 2), 16)) as [number, number, number];
}
const rgbToHex = (rgb: number[]) => `#${rgb.map((c) => Math.round(c).toString(16).padStart(2, "0")).join("")}`;
function rgbToHsv([r, g, b]: number[]): Hsv {
  const [R, G, B] = [r! / 255, g! / 255, b! / 255];
  const max = Math.max(R, G, B);
  const d = max - Math.min(R, G, B);
  const h = d === 0 ? 0 : max === R ? ((G - B) / d) % 6 : max === G ? (B - R) / d + 2 : (R - G) / d + 4;
  return { h: (h * 60 + 360) % 360, s: max === 0 ? 0 : d / max, v: max };
}
function hsvToRgb({ h, s, v }: Hsv) {
  const f = (n: number) => {
    const k = (n + h / 60) % 6;
    return (v - v * s * Math.max(0, Math.min(k, 4 - k, 1))) * 255;
  };
  return [f(5), f(3), f(1)];
}
function luminance(rgb: number[]) {
  const [r, g, b] = rgb.map((c) => {
    const x = c / 255;
    return x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
}
/** The WCAG contrast ratio between two hex colours. */
export function contrastRatio(a: string, b: string) {
  const x = hexToRgb(a);
  const y = hexToRgb(b);
  if (!x || !y) return 1;
  const [hi, lo] = [luminance(x), luminance(y)].sort((p, q) => q - p);
  return (hi! + 0.05) / (lo! + 0.05);
}

const DEFAULT_PRESETS: ColorPreset[] = [
  { name: "Harbour blue", value: "#1d4ed8" },
  { name: "Kelp", value: "#0f766e" },
  { name: "Moss", value: "#4d7c0f" },
  { name: "Ochre", value: "#b45309" },
  { name: "Brick", value: "#b91c1c" },
  { name: "Heather", value: "#7e22ce" },
  { name: "Slate", value: "#334155" },
  { name: "Sand", value: "#d6c7a1" },
];

function ColorField({
  label,
  value,
  onValueChange,
  presets = DEFAULT_PRESETS,
  contrastWith = "#ffffff",
  description,
  invalid = false,
  disabled = false,
  hideLabel = false,
  swatchOnly = false,
  swatchClassName,
  className,
}: ColorFieldProps) {
  const rgb = hexToRgb(value) ?? [0, 0, 0];
  const [hsv, setHsv] = React.useState<Hsv>(() => rgbToHsv(rgb));
  const [draft, setDraft] = React.useState<string | null>(null);
  // Keep the hue when the colour turns grey, so dragging back out of grey returns to it.
  React.useEffect(() => {
    if (rgbToHex(hsvToRgb(hsv)) !== value.toLowerCase()) {
      const next = rgbToHsv(hexToRgb(value) ?? [0, 0, 0]);
      setHsv((old) => ({ ...next, h: next.s === 0 ? old.h : next.h }));
    }
  }, [value]);
  const set = (next: Hsv) => {
    setHsv(next);
    onValueChange(rgbToHex(hsvToRgb(next)));
  };
  const area = React.useRef<HTMLDivElement>(null);
  const hueBar = React.useRef<HTMLDivElement>(null);
  const fromArea = (event: React.PointerEvent) => {
    const r = area.current!.getBoundingClientRect();
    set({ ...hsv, s: Math.min(1, Math.max(0, (event.clientX - r.left) / r.width)), v: Math.min(1, Math.max(0, 1 - (event.clientY - r.top) / r.height)) });
  };
  const fromHue = (event: React.PointerEvent) => {
    const r = hueBar.current!.getBoundingClientRect();
    set({ ...hsv, h: Math.min(359, Math.max(0, ((event.clientX - r.left) / r.width) * 360)) });
  };
  const ratio = contrastRatio(value, contrastWith);
  const passes = ratio >= 4.5;
  const pct = (n: number) => `${Math.round(n * 100)}%`;
  const drag = (handler: (event: React.PointerEvent) => void) => ({
    onPointerDown: (event: React.PointerEvent<HTMLDivElement>) => {
      event.currentTarget.setPointerCapture(event.pointerId);
      event.currentTarget.focus();
      handler(event);
    },
    onPointerMove: (event: React.PointerEvent<HTMLDivElement>) => event.currentTarget.hasPointerCapture(event.pointerId) && handler(event),
  });
  const thumb = "pointer-events-none absolute size-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white shadow-[0_0_0_1px_rgb(0_0_0/0.35),0_2px_4px_rgb(0_0_0/0.3)]";

  return (
    <FieldFrame label={label} description={description} invalid={invalid} hideLabel={hideLabel} className={className}>
      {({ controlId, descriptionId }) => (
        <PopoverPrimitive.Root>
          <div data-invalid={invalid || undefined} data-disabled={disabled || undefined} className={swatchOnly ? "contents" : cn(fieldBoxClass, "gap-2 ps-1")}>
            <PopoverPrimitive.Trigger
              id={swatchOnly ? controlId : undefined}
              type="button"
              disabled={disabled}
              aria-label={swatchOnly ? `${label}, ${value.toUpperCase()}` : `Choose ${label.toLowerCase()}`}
              aria-describedby={swatchOnly ? descriptionId : undefined}
              className={cn("size-7 shrink-0 cursor-pointer rounded-md shadow-[inset_0_0_0_1px_rgb(0_0_0/0.15)] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-solid focus-visible:outline-ring", swatchClassName)}
              style={{ background: value }}
            />
            {swatchOnly ? null : <input
              id={controlId}
              value={draft ?? value.toUpperCase()}
              disabled={disabled}
              spellCheck={false}
              autoComplete="off"
              aria-invalid={invalid || undefined}
              aria-describedby={descriptionId}
              onFocus={() => setDraft(value.toUpperCase())}
              onChange={(event) => setDraft(event.target.value)}
              onBlur={() => {
                const parsed = draft ? hexToRgb(draft) : null;
                if (parsed) onValueChange(rgbToHex(parsed));
                setDraft(null);
              }}
              onKeyDown={(event) => event.key === "Enter" && event.currentTarget.blur()}
              className="w-full min-w-0 bg-transparent font-mono text-sm uppercase outline-none"
            />}
          </div>
          <PopoverPrimitive.Portal>
            <PopoverPrimitive.Content align="start" sideOffset={6} collisionPadding={8} className={cn(fieldPanelClass, "grid w-64 gap-3 p-3")}>
              <div
                ref={area}
                role="slider"
                tabIndex={0}
                aria-label="Saturation and brightness"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={Math.round(hsv.s * 100)}
                aria-valuetext={`Saturation ${pct(hsv.s)}, brightness ${pct(hsv.v)}`}
                {...drag(fromArea)}
                onKeyDown={(event) => {
                  const d = event.shiftKey ? 0.1 : 0.02;
                  const moves: Record<string, Partial<Hsv>> = {
                    ArrowRight: { s: Math.min(1, hsv.s + d) },
                    ArrowLeft: { s: Math.max(0, hsv.s - d) },
                    ArrowUp: { v: Math.min(1, hsv.v + d) },
                    ArrowDown: { v: Math.max(0, hsv.v - d) },
                  };
                  const m = moves[event.key];
                  if (!m) return;
                  event.preventDefault();
                  set({ ...hsv, ...m });
                }}
                className="relative h-36 cursor-crosshair touch-none rounded-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                style={{ background: `linear-gradient(to top, #000, transparent), linear-gradient(to right, #fff, hsl(${hsv.h} 100% 50%))` }}
              >
                <span className={thumb} style={{ left: pct(hsv.s), top: pct(1 - hsv.v), background: value }} />
              </div>
              <div
                ref={hueBar}
                role="slider"
                tabIndex={0}
                aria-label="Hue"
                aria-valuemin={0}
                aria-valuemax={359}
                aria-valuenow={Math.round(hsv.h)}
                aria-valuetext={`${Math.round(hsv.h)} degrees`}
                {...drag(fromHue)}
                onKeyDown={(event) => {
                  const d = event.shiftKey ? 15 : 2;
                  const next = event.key === "ArrowRight" || event.key === "ArrowUp" ? hsv.h + d : event.key === "ArrowLeft" || event.key === "ArrowDown" ? hsv.h - d : null;
                  if (next === null) return;
                  event.preventDefault();
                  set({ ...hsv, h: (next + 360) % 360 });
                }}
                className="relative h-3 cursor-ew-resize touch-none rounded-full focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                style={{ background: "linear-gradient(to right, #f00, #ff0, #0f0, #0ff, #00f, #f0f, #f00)" }}
              >
                <span className={cn(thumb, "top-1/2")} style={{ left: `${(hsv.h / 360) * 100}%`, background: `hsl(${hsv.h} 100% 50%)` }} />
              </div>
              <div role="radiogroup" aria-label="Presets" className="grid grid-cols-8 gap-1.5">
                {presets.map((p, i) => {
                  const on = p.value.toLowerCase() === value.toLowerCase();
                  return (
                    <button
                      key={p.value}
                      type="button"
                      role="radio"
                      aria-checked={on}
                      aria-label={p.name}
                      title={p.name}
                      tabIndex={on || (i === 0 && !presets.some((x) => x.value.toLowerCase() === value.toLowerCase())) ? 0 : -1}
                      onClick={() => onValueChange(p.value.toLowerCase())}
                      onKeyDown={(event) => {
                        const dir = event.key === "ArrowRight" || event.key === "ArrowDown" ? 1 : event.key === "ArrowLeft" || event.key === "ArrowUp" ? -1 : 0;
                        if (!dir) return;
                        event.preventDefault();
                        const next = presets[(i + dir + presets.length) % presets.length]!;
                        onValueChange(next.value.toLowerCase());
                        const group = event.currentTarget.parentElement;
                        requestAnimationFrame(() => (group?.children[(i + dir + presets.length) % presets.length] as HTMLElement | undefined)?.focus());
                      }}
                      className="grid aspect-square place-items-center rounded-md shadow-[inset_0_0_0_1px_rgb(0_0_0/0.15)] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ring"
                      style={{ background: p.value }}
                    >
                      {on ? <IconCheck aria-hidden="true" className="size-3.5" style={{ color: contrastRatio(p.value, "#ffffff") >= 3 ? "#ffffff" : "#111827" }} /> : null}
                    </button>
                  );
                })}
              </div>
              {swatchOnly ? (
                <input
                  aria-label={`${label} hex code`}
                  value={draft ?? value.toUpperCase()}
                  disabled={disabled}
                  spellCheck={false}
                  autoComplete="off"
                  onFocus={() => setDraft(value.toUpperCase())}
                  onChange={(event) => setDraft(event.target.value)}
                  onBlur={() => {
                    const parsed = draft ? hexToRgb(draft) : null;
                    if (parsed) onValueChange(rgbToHex(parsed));
                    setDraft(null);
                  }}
                  onKeyDown={(event) => event.key === "Enter" && event.currentTarget.blur()}
                  className={cn(fieldBoxClass, "h-8 w-full min-w-0 font-mono text-sm uppercase")}
                />
              ) : null}
              <div className="flex items-center justify-between gap-2 border-t border-border pt-2.5 text-xs">
                <span className="inline-flex items-center gap-2">
                  <span aria-hidden="true" className="grid h-6 w-9 place-items-center rounded-md text-[11px] font-semibold" style={{ background: value, color: contrastWith }}>
                    Aa
                  </span>
                  <span className="text-muted-foreground">Text contrast</span>
                </span>
                <span className={cn("font-medium tabular-nums", passes ? "text-foreground" : "text-destructive")}>
                  {ratio.toFixed(1)}:1 {passes ? "passes" : "below 4.5:1"}
                </span>
              </div>
            </PopoverPrimitive.Content>
          </PopoverPrimitive.Portal>
        </PopoverPrimitive.Root>
      )}
    </FieldFrame>
  );
}

export { ColorField };

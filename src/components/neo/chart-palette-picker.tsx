"use client";

import * as React from "react";
import { IconAlertTriangle, IconCheck, IconCopy } from "@tabler/icons-react";

import { cn } from "@/lib/utils";
import { ColorField, contrastRatio } from "./color-field";
import { CHART_PALETTE_SURFACES, chartPaletteCode, chartPalettePresets, type ChartPaletteColors, type ChartPalettePreset, type ChartPaletteSurface, type ChartPaletteValue } from "./chart-palette";

/**
 * neo/ui: a picker for chart palettes. Start from a preset, choose the surface, then change any
 * of the four colours; each one shows its contrast against the card, since marks need 3:1 to be
 * seen. With an "auto" surface the light-site and dark-site colours are edited separately.
 * "Copy code" gives the palette as a `ChartPalette` snippet.
 */
export interface ChartPalettePickerProps {
  value: ChartPaletteValue;
  onValueChange: (value: ChartPaletteValue) => void;
  presets?: ChartPalettePreset[];
  className?: string;
}

const SLOTS: { key: keyof ChartPaletteColors; label: string; use: string }[] = [
  { key: "main", label: "Main", use: "Leading series" },
  { key: "second", label: "Second", use: "Next series" },
  { key: "alert", label: "Alert", use: "Warnings, highlights" },
  { key: "fourth", label: "Fourth", use: "Other series" },
];

// Mix a hex colour towards white, in sRGB, so a lightened colour can be edited as a hex code.
function lightenHex(hex: string, amount = 0.3) {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex);
  if (!m) return hex;
  const n = parseInt(m[1]!, 16);
  const ch = [n >> 16, (n >> 8) & 255, n & 255].map((c) => Math.round(c + (255 - c) * amount));
  return `#${ch.map((c) => c.toString(16).padStart(2, "0")).join("")}`;
}
const lightenAll = (c: ChartPaletteColors): ChartPaletteColors => ({ main: lightenHex(c.main), second: lightenHex(c.second), alert: lightenHex(c.alert), fourth: lightenHex(c.fourth) });
const same = (a: ChartPaletteValue, b: ChartPaletteValue) => JSON.stringify([a.light, a.dark, a.surface ?? "auto"]) === JSON.stringify([b.light, b.dark, b.surface ?? "auto"]);

function ChartPalettePicker({ value, onValueChange, presets = chartPalettePresets, className }: ChartPalettePickerProps) {
  const surface = value.surface ?? "auto";
  const [side, setSide] = React.useState<"light" | "dark">(surface === "dark" ? "dark" : "light");
  const editing: "light" | "dark" = surface === "auto" ? side : surface;
  const colors = editing === "dark" ? (value.dark ?? lightenAll(value.light)) : value.light;
  const card = CHART_PALETTE_SURFACES[editing].card;
  const [copied, setCopied] = React.useState(false);
  const codeRef = React.useRef<HTMLTextAreaElement>(null);
  const matched = presets.find((p) => same(p, value));
  const presetsId = React.useId();

  const setColor = (key: keyof ChartPaletteColors, next: string) => {
    if (editing === "dark") onValueChange({ ...value, name: undefined, dark: { ...colors, [key]: next } });
    else onValueChange({ ...value, name: undefined, light: { ...value.light, [key]: next } });
  };
  const copy = async () => {
    const code = chartPaletteCode(value);
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      codeRef.current?.select();
    }
  };

  return (
    <div data-slot="chart-palette-picker" className={cn("grid gap-4 rounded-xl border border-border bg-card p-4 text-card-foreground", className)}>
      <div className="grid gap-2">
        <span id={presetsId} className="text-xs font-medium">
          Start from
        </span>
        <div role="radiogroup" aria-labelledby={presetsId} className="flex flex-wrap gap-1.5">
          {presets.map((p) => {
            const on = matched?.id === p.id;
            const shown = p.surface === "dark" ? (p.dark ?? p.light) : p.light;
            return (
              <button
                key={p.id}
                type="button"
                role="radio"
                aria-checked={on}
                onClick={() => {
                  onValueChange({ name: p.name, light: p.light, dark: p.dark, surface: p.surface });
                  setSide(p.surface === "dark" ? "dark" : "light");
                }}
                className={cn("inline-flex h-8 items-center gap-2 rounded-(--radius-pill) border px-2.5 text-xs hover:bg-muted focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-ring", on ? "border-foreground font-semibold" : "border-border")}
              >
                <span aria-hidden="true" className="flex -space-x-1">
                  {(["main", "second", "alert", "fourth"] as const).map((k) => (
                    <span key={k} className="size-3 rounded-full ring-1 ring-[var(--card)]" style={{ background: shown[k] }} />
                  ))}
                </span>
                {p.name}
              </button>
            );
          })}
          {!matched ? <span className="inline-flex h-8 items-center px-1 text-xs text-muted-foreground">Custom</span> : null}
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <div role="group" aria-label="Surface" className="flex rounded-md bg-muted p-0.5 text-xs">
          {(["auto", "light", "dark"] as ChartPaletteSurface[]).map((s) => (
            <button
              key={s}
              type="button"
              aria-pressed={surface === s}
              onClick={() => {
                onValueChange({ ...value, surface: s, dark: s === "light" ? value.dark : (value.dark ?? lightenAll(value.light)) });
                if (s !== "auto") setSide(s);
              }}
              className={cn("h-7 rounded-md px-2.5 font-medium focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-ring", surface === s ? "bg-card text-foreground shadow-[0_1px_2px_rgb(16_24_40/0.1)]" : "text-muted-foreground")}
            >
              {s === "auto" ? "Follow the site" : `Always ${s}`}
            </button>
          ))}
        </div>
        {surface === "auto" ? (
          <div role="group" aria-label="Colours for" className="flex gap-1 text-xs">
            {(["light", "dark"] as const).map((s) => (
              <button
                key={s}
                type="button"
                aria-pressed={side === s}
                onClick={() => setSide(s)}
                className={cn("h-7 rounded-(--radius-pill) border px-2.5 focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-ring", side === s ? "border-foreground font-medium" : "border-border text-muted-foreground")}
              >
                {s === "light" ? "Light site" : "Dark site"}
              </button>
            ))}
          </div>
        ) : null}
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        {SLOTS.map((slot) => {
          const c = colors[slot.key];
          const ratio = contrastRatio(c, card);
          const ok = ratio >= 3;
          return (
            <ColorField
              key={`${editing}-${slot.key}`}
              label={`${slot.label} · ${slot.use}`}
              value={c}
              onValueChange={(next) => setColor(slot.key, next)}
              contrastWith={editing === "dark" ? "#14161f" : "#ffffff"}
              invalid={!ok}
              description={
                <span className="inline-flex items-center gap-1 tabular-nums">
                  {ok ? <IconCheck aria-hidden="true" className="size-3.5" /> : <IconAlertTriangle aria-hidden="true" className="size-3.5" />}
                  {ratio.toFixed(1)}:1 on the {editing} card{ok ? "" : ", too faint for marks (3:1)"}
                </span>
              }
            />
          );
        })}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3">
        <span className="text-xs text-muted-foreground">Cards use it with look=&quot;palette&quot; inside ChartPalette.</span>
        <button type="button" onClick={copy} className="inline-flex h-8 items-center gap-1.5 rounded-md border border-border px-3 text-xs font-medium hover:bg-muted focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-ring">
          {copied ? <IconCheck aria-hidden="true" className="size-3.5" /> : <IconCopy aria-hidden="true" className="size-3.5" />}
          {copied ? "Copied" : "Copy code"}
        </button>
      </div>
      <textarea ref={codeRef} readOnly aria-label="Palette code" value={chartPaletteCode(value)} className="sr-only" tabIndex={-1} />
      <p className="sr-only" aria-live="polite">
        {copied ? "Palette code copied" : ""}
      </p>
    </div>
  );
}

export { ChartPalettePicker };

"use client";

import * as React from "react";
import type { ChartCardLook } from "@/components/neo/chart-card";
import { ChartPalette, chartPalettePresets, type ChartPaletteValue } from "@/components/neo/chart-palette";
import { ChartPalettePicker } from "@/components/neo/chart-palette-picker";
import { PeriodTabs } from "@/components/neo/period-tabs";

const looks: { value: ChartCardLook; label: string }[] = [
  { value: "vivid", label: "Vivid" },
  { value: "night", label: "Night" },
  { value: "ticks", label: "Ticks" },
  { value: "solid", label: "Solid" },
  { value: "plain", label: "Plain" },
  { value: "prism", label: "Prism" },
  { value: "spectrum", label: "Spectrum" },
  { value: "sunset", label: "Sunset" },
  { value: "palette", label: "Palette" },
];

// The visitor's own palette is kept in this browser so every chart page opens with it.
const STORE = "neo-chart-palette";
const MODE = "neo-chart-colours";
function readPalette(): ChartPaletteValue {
  try {
    const saved = window.localStorage.getItem(STORE);
    if (saved) return JSON.parse(saved) as ChartPaletteValue;
  } catch {
    // Storage can be blocked; fall back to the first preset.
  }
  const first = chartPalettePresets[0]!;
  return { name: first.name, light: first.light, dark: first.dark, surface: first.surface };
}

// One saved palette for the whole page: the page look bar and every card read and write it.
let current: ChartPaletteValue | null = null;
const listeners = new Set<() => void>();
const getPalette = () => (current ??= readPalette());
const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

/** The visitor's palette and a setter that saves it in this browser and updates every card. */
export function useSavedPalette() {
  const palette = React.useSyncExternalStore(subscribe, getPalette, getPalette);
  const save = React.useCallback((next: ChartPaletteValue) => {
    current = next;
    try {
      window.localStorage.setItem(STORE, JSON.stringify(next));
    } catch {
      // Not saved; the palette still applies on this page.
    }
    listeners.forEach((listener) => listener());
  }, []);
  return [palette, save] as const;
}

/**
 * When a page sets one look for every card, each LookDemo follows it and hides its own switches.
 * "own" also hides them but keeps each card's starting look. null leaves the card's switches in place.
 */
export const PageLookContext = React.createContext<ChartCardLook | "own" | null>(null);

/** Shows a chart card with a switch for its `look`, starting from the card's own default. */
export function LookDemo({
  initial,
  wide = false,
  children,
}: {
  initial: ChartCardLook;
  /** For a card laid out as a full-width row. */
  wide?: boolean;
  children: (look: ChartCardLook) => React.ReactNode;
}) {
  const [look, setLook] = React.useState<ChartCardLook>(initial);
  const [palette, save] = useSavedPalette();
  const [mine, setMine] = React.useState(() => {
    try {
      return window.localStorage.getItem(MODE) === "palette";
    } catch {
      return false;
    }
  });
  const choose = (next: boolean) => {
    setMine(next);
    try {
      window.localStorage.setItem(MODE, next ? "palette" : "own");
    } catch {
      // Not saved; the choice still applies on this page.
    }
  };
  // Prism, Spectrum and Sunset keep their own colours; the Palette look always uses the palette.
  const fixed = look === "prism" || look === "spectrum" || look === "sunset";
  const usePalette = look === "palette" || (mine && !fixed);
  const pageLook = React.useContext(PageLookContext);
  if (pageLook) {
    const shown = pageLook === "own" ? initial : pageLook;
    // The Palette look draws from the visitor's saved palette, as the card's own switch would.
    return (
      <div data-look-demo="" className="grid w-full [&>*]:min-w-0">
        {shown === "palette" ? <ChartPalette palette={palette}>{children(shown)}</ChartPalette> : children(shown)}
      </div>
    );
  }
  return (
    <div data-look-demo="" className={wide ? "mx-auto grid w-full max-w-4xl gap-3 [&>*]:min-w-0" : "mx-auto grid w-full max-w-xl gap-3 [&>*]:min-w-0"}>
      <div data-slot="demo-controls" className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1.5 text-xs text-muted-foreground">
        <span>Card look</span>
        {/* Nine looks are wider than a phone; the switch scrolls inside its own box. */}
        <div className="max-w-full min-w-0 overflow-x-auto">
          <PeriodTabs aria-label="Card look" options={looks} value={look} onValueChange={(v) => setLook(v as ChartCardLook)} />
        </div>
      </div>
      <div data-slot="demo-controls" className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1.5 text-xs text-muted-foreground">
        <span>Colours</span>
        <PeriodTabs
          aria-label="Colours"
          options={[
            { value: "own", label: "Card's own" },
            { value: "palette", label: "My palette" },
          ]}
          value={mine ? "palette" : "own"}
          onValueChange={(v) => choose(v === "palette")}
        />
        {fixed && mine ? <span>{looks.find((l) => l.value === look)?.label} keeps its own colours.</span> : null}
      </div>
      {usePalette ? (
        <div data-slot="demo-controls">
          <ChartPalettePicker value={palette} onValueChange={save} />
        </div>
      ) : null}
      {usePalette ? <ChartPalette palette={palette}>{children(look)}</ChartPalette> : children(look)}
    </div>
  );
}

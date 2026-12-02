"use client";

import * as React from "react";

/**
 * neo/ui: colour palettes for chart cards. A palette names four colours, the ones every card on
 * the "palette" look draws in: `main` for the leading series, `second` for the next, `alert`
 * for warnings and highlights, and `fourth` for the rest. It can carry its own colours for a dark
 * site, or let neo lighten the light ones, and it picks a surface: "auto" follows the site theme,
 * "light" and "dark" stay put. Wrap cards in `ChartPalette` to apply one; `chartPalettePresets`
 * holds ready-made ones to use as they are or to start from.
 */
export interface ChartPaletteColors {
  main: string;
  second: string;
  alert: string;
  fourth: string;
}

export type ChartPaletteSurface = "auto" | "light" | "dark";

export interface ChartPaletteValue {
  /** Shown in pickers and copied code. */
  name?: string;
  light: ChartPaletteColors;
  /** Colours for a dark surface. Left out, neo lightens the light ones. */
  dark?: ChartPaletteColors;
  /** Defaults to "auto". */
  surface?: ChartPaletteSurface;
}

export interface ChartPalettePreset extends ChartPaletteValue {
  id: string;
  name: string;
}

export const chartPalettePresets: ChartPalettePreset[] = [
  {
    id: "prism",
    name: "Prism",
    light: { main: "#6a45e8", second: "#0b9cb4", alert: "#c4339a", fourth: "#3f63e0" },
    dark: { main: "#a990ff", second: "#45d5ea", alert: "#f27fd2", fourth: "#86a0ff" },
  },
  {
    id: "neon",
    name: "Neon night",
    light: { main: "#2ee8de", second: "#b47bff", alert: "#ff6a5f", fourth: "#6f8bff" },
    surface: "dark",
  },
  {
    id: "sunset",
    name: "Sunset",
    light: { main: "#d6246e", second: "#f59e0b", alert: "#7c3aed", fourth: "#ea580c" },
    dark: { main: "#ff6fa5", second: "#fbbf24", alert: "#b794f6", fourth: "#fb923c" },
  },
  {
    id: "harbour",
    name: "Harbour",
    light: { main: "#1d4ed8", second: "#0f766e", alert: "#dc2626", fourth: "#a16207" },
    dark: { main: "#7aa2ff", second: "#2dd4bf", alert: "#f87171", fourth: "#facc15" },
  },
  {
    id: "forest",
    name: "Forest",
    light: { main: "#15803d", second: "#65a30d", alert: "#c2410c", fourth: "#0f766e" },
    dark: { main: "#4ade80", second: "#bef264", alert: "#fb923c", fourth: "#5eead4" },
  },
  {
    id: "graphite",
    name: "Graphite",
    light: { main: "#334155", second: "#64748b", alert: "#e11d48", fourth: "#0284c7" },
    dark: { main: "#e2e8f0", second: "#94a3b8", alert: "#fb7185", fourth: "#38bdf8" },
  },
];

/** The card colours a surface uses, light and dark. */
export const CHART_PALETTE_SURFACES = {
  light: { card: "#ffffff", text: "#1f2430", mutedText: "#5b6170", border: "#e4e6ee", muted: "#f4f5f8" },
  dark: { card: "#14161f", text: "#f1f3f8", mutedText: "#a9afbe", border: "#2b2f3d", muted: "#1d2030" },
};

const SLOTS = ["main", "second", "alert", "fourth"] as const;
const lighten = (c: string) => `color-mix(in oklab, ${c} 70%, white)`;

/** The palette's colours for a dark surface: its own, or the light ones lightened. */
export function darkColors(palette: ChartPaletteValue): ChartPaletteColors {
  return palette.dark ?? { main: lighten(palette.light.main), second: lighten(palette.light.second), alert: lighten(palette.light.alert), fourth: lighten(palette.light.fourth) };
}

/**
 * The CSS variables a card on the "palette" look reads: `--pal-*` for a light site and
 * `--pal-*-dark` for a dark one. A fixed surface sets both to the same values.
 */
export function chartPaletteVars(palette: ChartPaletteValue): React.CSSProperties {
  const surface = palette.surface ?? "auto";
  const light = surface === "dark" ? darkColors(palette) : palette.light;
  const dark = surface === "light" ? palette.light : darkColors(palette);
  const lightSurface = CHART_PALETTE_SURFACES[surface === "dark" ? "dark" : "light"];
  const darkSurface = CHART_PALETTE_SURFACES[surface === "light" ? "light" : "dark"];
  const vars: Record<string, string> = {};
  for (const slot of SLOTS) {
    vars[`--pal-${slot}`] = light[slot];
    vars[`--pal-${slot}-dark`] = dark[slot];
  }
  for (const [key, value] of Object.entries(lightSurface)) vars[`--pal-${key}`] = value;
  for (const [key, value] of Object.entries(darkSurface)) vars[`--pal-${key}-dark`] = value;
  return vars as React.CSSProperties;
}

export const ChartPaletteContext = React.createContext<ChartPaletteValue | null>(null);

/** The palette in force for cards inside a `ChartPalette`, or null. */
export function useChartPalette() {
  return React.useContext(ChartPaletteContext);
}

export interface ChartPaletteProps {
  palette: ChartPaletteValue;
  children: React.ReactNode;
}

/** Applies a palette to every chart card inside it that uses the "palette" look. */
export function ChartPalette({ palette, children }: ChartPaletteProps) {
  return <ChartPaletteContext.Provider value={palette}>{children}</ChartPaletteContext.Provider>;
}

/** Code that recreates a palette, for a copy button. */
export function chartPaletteCode(palette: ChartPaletteValue) {
  const colors = (c: ChartPaletteColors) => `{ main: "${c.main}", second: "${c.second}", alert: "${c.alert}", fourth: "${c.fourth}" }`;
  const lines = [`  light: ${colors(palette.light)},`];
  if (palette.dark) lines.push(`  dark: ${colors(palette.dark)},`);
  if (palette.surface && palette.surface !== "auto") lines.push(`  surface: "${palette.surface}",`);
  return `const palette = {\n${lines.join("\n")}\n};\n\n<ChartPalette palette={palette}>\n  {/* cards with look="palette" */}\n</ChartPalette>`;
}

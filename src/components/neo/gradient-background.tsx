"use client";

import * as React from "react";

import { cn } from "@/lib/utils";

import { CopyButton } from "./copy-button";
import { useLookColors, type ChartCardLook } from "./chart-card";

/**
 * neo/ui: a gradient behind your content, with forty ready-made palettes in three sets: sky, sea and
 * colour. The colours are fixed: a gradient keeps them on every card look and in dark mode. Content
 * goes on a panel of the card's own colour, so it reads on all forty.
 */
/** Two or more CSS colours, spaced evenly from top to bottom. */
export type GradientStops = readonly string[];

export interface GradientPreset {
  id: string;
  name: string;
  set: "sky" | "sea" | "colour";
  colors: GradientStops;
}

const preset = (set: GradientPreset["set"], id: string, name: string, colors: GradientStops): GradientPreset => ({ id, name, set, colors });

export const gradientPresets: readonly GradientPreset[] = [
  preset("sky", "night-watch", "Night watch", ["#0B1026", "#1B2350", "#3A3F7A", "#6E5A93"]),
  preset("sky", "early-frost", "Early frost", ["#1E2A5A", "#3E5A9A", "#8FA6CF", "#D7C3D3"]),
  preset("sky", "peach-window", "Peach window", ["#4B5E9C", "#A58CB8", "#F2A7A0", "#FFD3A5"]),
  preset("sky", "linen-morning", "Linen morning", ["#8FB8E0", "#BFD6EC", "#E8EEF3", "#F7EFE2"]),
  preset("sky", "clear-day", "Clear day", ["#2D7FD3", "#5FA4E8", "#A9CFF3", "#E9F4FD"]),
  preset("sky", "wheat-field", "Wheat field", ["#6FA3D8", "#B9C9D9", "#EBD7B1", "#F6C58A"]),
  preset("sky", "clay-oven", "Clay oven", ["#F2C14E", "#F29A4A", "#E8644C", "#A63D55"]),
  preset("sky", "lantern", "Lantern", ["#2B1B4A", "#8A2F5E", "#E8554A", "#FFB45E"]),
  preset("sky", "heather-hill", "Heather hill", ["#141B3D", "#3D2C6B", "#8C4F8E", "#E58A86"]),
  preset("sky", "inkwell", "Inkwell", ["#04060F", "#0A1024", "#14213F", "#22355E"]),
  preset("sea", "bay-window", "Bay window", ["#D9F7F2", "#86DED6", "#2BB8C6", "#0E86A8"]),
  preset("sea", "lagoon", "Lagoon", ["#A8EDE6", "#4FC6CF", "#1A93B6", "#0B6A93"]),
  preset("sea", "kelp-bay", "Kelp bay", ["#6CCFD6", "#2C9FC0", "#1573A3", "#0B5283"]),
  preset("sea", "ferry-blue", "Ferry blue", ["#2F8FCB", "#1767A8", "#0C4A88", "#08356A"]),
  preset("sea", "night-swim", "Night swim", ["#145A96", "#0E4277", "#0A2F5C", "#072044"]),
  preset("sea", "deep-current", "Deep current", ["#0C3A6C", "#092A54", "#071D3D", "#04142C"]),
  preset("sea", "anchor", "Anchor", ["#082546", "#061A35", "#041226", "#020B19"]),
  preset("sea", "slate-harbour", "Slate harbour", ["#051833", "#041026", "#030A1A", "#020611"]),
  preset("sea", "black-pearl", "Black pearl", ["#04102A", "#030B1D", "#020714", "#01040C"]),
  preset("sea", "lamp-out", "Lamp out", ["#030C20", "#020815", "#01050D", "#010207"]),
  preset("colour", "velvet-curtain", "Velvet curtain", ["#0A0A1F", "#2A1650", "#7B2CBF", "#E05297", "#FFC2E0"]),
  preset("colour", "plum-jam", "Plum jam", ["#F3E8FF", "#C084FC", "#9333EA", "#6B21A8", "#2E1065"]),
  preset("colour", "kingfisher", "Kingfisher", ["#0B3D2E", "#0F7B6C", "#1C9BB8", "#3E5FD9", "#2A1E7A"]),
  preset("colour", "arcade", "Arcade", ["#00F5D4", "#00BBF9", "#4361EE", "#9B5DE5", "#F15BB5"]),
  preset("colour", "brick-lane", "Brick lane", ["#FFE4E1", "#F28B82", "#C0262E", "#6E0F1A", "#2A0A0D"]),
  preset("colour", "tea-rose", "Tea rose", ["#FFF4EC", "#F8D7C9", "#E8A598", "#C27C7E", "#7A4A57"]),
  preset("colour", "rain-slate", "Rain slate", ["#F1F5F9", "#CBD5E1", "#94A3B8", "#475569", "#0F172A"]),
  preset("colour", "fruit-stand", "Fruit stand", ["#FFE14D", "#FF9F1C", "#FF4F79", "#B5179E", "#5A189A"]),
  preset("colour", "forge", "Forge", ["#0D0D0D", "#3A0A0A", "#A10E0E", "#FF4D1C", "#FFB347"]),
  preset("colour", "sugar-paper", "Sugar paper", ["#FFD6EC", "#FFB3DE", "#D6B8FF", "#A9C8FF", "#C9F2FF"]),
  preset("colour", "pea-shoot", "Pea shoot", ["#F7F3E3", "#DCE6B8", "#A9C97A", "#5E8F4A", "#24452C"]),
  preset("colour", "cold-spring", "Cold spring", ["#E0F7FF", "#7FD4F5", "#2A8FD8", "#1446A0", "#0A1A4A"]),
  preset("colour", "grapefruit", "Grapefruit", ["#FFE5D9", "#FFB4A2", "#FF6F61", "#E63E6D", "#6B1E4F"]),
  preset("colour", "wisteria", "Wisteria", ["#F6F0FF", "#DCC8FF", "#B49CFF", "#7C6CF2", "#3B2E9E"]),
  preset("colour", "cedar-chest", "Cedar chest", ["#FFF5E1", "#F4D6A0", "#E0A96D", "#B5674D", "#5E3023"]),
  preset("colour", "lime-zest", "Lime zest", ["#F4FF61", "#B8F94A", "#4FE08A", "#12B5A6", "#0A5C7A"]),
  preset("colour", "eucalyptus", "Eucalyptus", ["#F2FFF9", "#C7F2E3", "#8FD9C4", "#5BA7A0", "#2F5D62"]),
  preset("colour", "radish", "Radish", ["#FFE3E3", "#FF8FA3", "#FF4D6D", "#6FD08C", "#1F7A4C"]),
  preset("colour", "marigold", "Marigold", ["#FFF1B8", "#FFC24B", "#FF8A3D", "#F2545B", "#8E1F4A"]),
  preset("colour", "northern-sky", "Northern sky", ["#0B1033", "#3B1E8A", "#2E8BC0", "#4FF0B4", "#D6FFE9"]),
];

/** The CSS for a gradient, with its colours spaced evenly. */
export function gradientCss(colors: GradientStops, angle = 180) {
  const last = Math.max(1, colors.length - 1);
  return `linear-gradient(${angle}deg, ${colors.map((color, i) => `${color} ${Math.round((i / last) * 100)}%`).join(", ")})`;
}

const find = (id: string) => gradientPresets.find((entry) => entry.id === id) ?? gradientPresets[0]!;

export interface GradientBackgroundProps extends React.ComponentProps<"div"> {
  /** The id of a ready-made palette. Defaults to clear-day. */
  preset?: string;
  /** Your own colours, two or more, top to bottom. Wins over `preset`. */
  colors?: GradientStops;
  /** Direction in degrees. 180 runs top to bottom, the default. */
  angle?: number;
}

function GradientBackground({ preset: id = "clear-day", colors, angle = 180, className, style, children, ...props }: GradientBackgroundProps) {
  return (
    <div
      data-slot="gradient-background"
      className={cn("flex min-w-0 items-end rounded-md p-4", className)}
      style={{ backgroundImage: gradientCss(colors ?? find(id).colors, angle), ...style }}
      {...props}
    >
      {children ? <div className="w-full rounded-md border border-border bg-card p-4 text-card-foreground">{children}</div> : null}
    </div>
  );
}

export interface GradientPickerProps extends Omit<React.ComponentProps<"div">, "onChange" | "defaultValue"> {
  value: string;
  onValueChange: (id: string) => void;
  presets?: readonly GradientPreset[];
  look?: ChartCardLook;
  /** Any CSS colour. Pass the card's accent. */
  accent?: string;
  /** Interface copy, for translation. */
  labels?: Partial<{ sky: string; sea: string; colour: string; copy: string }>;
}

/** Swatches for every palette, and a button that copies the chosen one as CSS. */
function GradientPicker({ value, onValueChange, presets = gradientPresets, look = "vivid", accent = "var(--color-chart-1)", labels, className, ...props }: GradientPickerProps) {
  const copy = { sky: "Sky", sea: "Sea", colour: "Colour", copy: "Copy CSS", ...labels };
  const group = React.useId();
  const colors = useLookColors(look, accent);
  const chosen = presets.find((entry) => entry.id === value) ?? presets[0];
  if (!chosen) return null;
  return (
    <div data-slot="gradient-picker" className={cn("mt-2 grid min-w-0 gap-4", className)} {...props}>
      {(["sky", "sea", "colour"] as const).map((set) => {
        const entries = presets.filter((entry) => entry.set === set);
        if (!entries.length) return null;
        return (
          <fieldset key={set} className="m-0 grid min-w-0 gap-1.5 border-0 p-0">
            <legend className="mb-1.5 p-0 text-xs font-medium text-muted-foreground">{copy[set]}</legend>
            <div className="grid grid-cols-5 gap-2 @2xl/chart-card:grid-cols-10">
              {entries.map((entry) => (
                <label key={entry.id} title={entry.name} className="relative block cursor-pointer">
                  <input
                    type="radio"
                    name={group}
                    value={entry.id}
                    checked={entry.id === chosen.id}
                    onChange={() => onValueChange(entry.id)}
                    aria-label={entry.name}
                    className="peer absolute inset-0 m-0 size-full cursor-pointer opacity-0"
                  />
                  <span
                    aria-hidden="true"
                    className="block h-12 rounded-sm bg-origin-border border border-foreground/20 outline-offset-2 peer-checked:outline-2 peer-checked:outline-solid peer-checked:outline-(--gradient-ring) peer-focus-visible:outline-3 peer-focus-visible:outline-solid peer-focus-visible:outline-foreground"
                    style={{ backgroundImage: gradientCss(entry.colors), "--gradient-ring": colors.main } as React.CSSProperties}
                  />
                </label>
              ))}
            </div>
          </fieldset>
        );
      })}
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <p aria-live="polite" className="text-sm text-muted-foreground">
          <b className="block font-semibold text-foreground">{chosen.name}</b> <span className="block tabular-nums">{chosen.colors.join(" ")}</span>
        </p>
        <CopyButton look={look} accent={accent} value={`background: ${gradientCss(chosen.colors)};`} label={copy.copy} />
      </div>
    </div>
  );
}

export { GradientBackground, GradientPicker };

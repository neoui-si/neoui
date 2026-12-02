"use client";

import * as React from "react";

import { cn } from "@/lib/utils";

/**
 * neo/ui geo map: a choropleth. Each area is a real outline passed as an SVG path (or, without paths,
 * a shape on a shared lattice), filled by its value in five steps of one colour. A legend panel
 * switches between area and region level, reads out the picked area and lists the ramp. Areas are
 * one tab stop; arrow keys move to the nearest area in that direction and Enter pins one.
 */
export interface GeoChoroplethCounty {
  id: string;
  name: string;
  /** Region id the county belongs to. */
  region: string;
  /** SVG path of the area's outline in the `viewBox` box. Leave it out to place the area on the lattice. */
  path?: string;
  /** A point inside the area, for the flagship marker and arrow-key moves. Needed with `path`. */
  center?: [x: number, y: number];
  /** Column and row on the lattice, counted from the top left. Used when there is no `path`. */
  col?: number;
  row?: number;
  value: number;
  /** Draws a diamond marker, for the county that holds a flagship store. */
  flagship?: boolean;
}

export interface GeoChoroplethRegion {
  id: string;
  name: string;
}

export type GeoChoroplethLevel = "county" | "region";

export interface GeoChoroplethProps {
  counties: GeoChoroplethCounty[];
  regions: GeoChoroplethRegion[];
  /** Lattice size, used for areas without a `path`. */
  cols?: number;
  rows?: number;
  /** Size of the box the area paths are drawn in. Defaults to 640 × 460. */
  viewBox?: [width: number, height: number];
  /** What one area and many areas are called. Defaults to county and counties. */
  unit?: { one: string; many: string };
  /** What the value measures, e.g. "Avg. sales per store". */
  valueLabel: string;
  formatValue?: (value: number) => string;
  /** Mark colour. Five steps of it, lightest to strongest, fill the map. */
  color?: string;
  level?: GeoChoroplethLevel;
  defaultLevel?: GeoChoroplethLevel;
  onLevelChange?: (level: GeoChoroplethLevel) => void;
  selectedId?: string | null;
  onSelectedChange?: (id: string | null) => void;
  className?: string;
}

const STEPS = 5;
const LATTICE_W = 640;
const LATTICE_H = 460;
const MIX = [20, 38, 56, 74, 92];

function seeded(seed: number) {
  return () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };
}

export function GeoChoropleth({
  counties,
  regions,
  cols = 1,
  rows = 1,
  viewBox = [LATTICE_W, LATTICE_H],
  unit = { one: "county", many: "counties" },
  valueLabel,
  formatValue = (v) => v.toLocaleString("en-GB"),
  color = "#0ea5e9",
  level: levelProp,
  defaultLevel = "county",
  onLevelChange,
  selectedId: selectedProp,
  onSelectedChange,
  className,
}: GeoChoroplethProps) {
  const uid = React.useId();
  const [levelState, setLevelState] = React.useState(defaultLevel);
  const level = levelProp ?? levelState;
  const [selState, setSelState] = React.useState<string | null>(null);
  const selected = selectedProp !== undefined ? selectedProp : selState;
  const [hover, setHover] = React.useState<string | null>(null);
  const [focusId, setFocusId] = React.useState(counties[0]?.id ?? "");
  const refs = React.useRef(new Map<string, SVGPathElement>());

  const setLevel = (next: GeoChoroplethLevel) => {
    setLevelState(next);
    onLevelChange?.(next);
  };
  const select = (id: string | null) => {
    setSelState(id);
    onSelectedChange?.(id);
  };

  // A jittered lattice: neighbours share vertices, so borders meet with no gaps.
  const verts = React.useMemo(() => {
    const rand = seeded(cols * 31 + rows * 7 + 11);
    const cw = (LATTICE_W - 24) / cols;
    const ch = (LATTICE_H - 24) / rows;
    return Array.from({ length: rows + 1 }, (_, r) =>
      Array.from({ length: cols + 1 }, (_, c) => {
        const edge = r === 0 || c === 0 || r === rows || c === cols;
        const j = edge ? 0.14 : 0.32;
        return [12 + (c + (rand() - 0.5) * 2 * j) * cw, 12 + (r + (rand() - 0.5) * 2 * j) * ch] as const;
      }),
    );
  }, [cols, rows]);

  const shapes = React.useMemo(
    () =>
      counties.map((county) => {
        if (county.path) {
          const [cx, cy] = county.center ?? [0, 0];
          return { county, d: county.path, cx, cy };
        }
        const { col: c = 0, row: r = 0 } = county;
        const pts = [verts[r]![c]!, verts[r]![c + 1]!, verts[r + 1]![c + 1]!, verts[r + 1]![c]!];
        const d = `M${pts.map((p) => `${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join("L")}Z`;
        const cx = pts.reduce((s, p) => s + p[0], 0) / 4;
        const cy = pts.reduce((s, p) => s + p[1], 0) / 4;
        return { county, d, cx, cy };
      }),
    [counties, verts],
  );

  // Edges where two neighbours sit in different regions get a heavier line.
  const regionEdges = React.useMemo(() => {
    const at = new Map(counties.filter((k) => !k.path).map((k) => [`${k.col},${k.row}`, k]));
    let d = "";
    for (const k of counties) {
      if (k.path || k.col === undefined || k.row === undefined) continue;
      const right = at.get(`${k.col + 1},${k.row}`);
      const below = at.get(`${k.col},${k.row + 1}`);
      if (right && right.region !== k.region) {
        const a = verts[k.row]![k.col + 1]!;
        const b = verts[k.row + 1]![k.col + 1]!;
        d += `M${a[0].toFixed(1)} ${a[1].toFixed(1)}L${b[0].toFixed(1)} ${b[1].toFixed(1)}`;
      }
      if (below && below.region !== k.region) {
        const a = verts[k.row + 1]![k.col]!;
        const b = verts[k.row + 1]![k.col + 1]!;
        d += `M${a[0].toFixed(1)} ${a[1].toFixed(1)}L${b[0].toFixed(1)} ${b[1].toFixed(1)}`;
      }
    }
    return d;
  }, [counties, verts]);

  const regionAvg = React.useMemo(() => {
    const map = new Map<string, number>();
    for (const r of regions) {
      const list = counties.filter((k) => k.region === r.id);
      map.set(r.id, list.reduce((s, k) => s + k.value, 0) / Math.max(1, list.length));
    }
    return map;
  }, [counties, regions]);

  const values = counties.map((k) => k.value);
  const min = Math.floor(Math.min(...values) / 50) * 50;
  const max = Math.ceil(Math.max(...values) / 50) * 50;
  const span = Math.max(1, max - min);
  const bin = (v: number) => Math.min(STEPS - 1, Math.max(0, Math.floor(((v - min) / span) * STEPS)));
  const fillFor = (i: number) => `color-mix(in oklab, ${color} ${MIX[i]}%, var(--color-card))`;
  const valueOf = (k: GeoChoroplethCounty) => (level === "region" ? regionAvg.get(k.region)! : k.value);

  const activeId = hover ?? selected ?? null;
  const active = counties.find((k) => k.id === activeId) ?? null;
  const activeRegion = active ? regions.find((r) => r.id === active.region) : null;
  const overall = values.reduce((s, v) => s + v, 0) / values.length;
  const activeValue = active ? valueOf(active) : overall;
  const diff = (activeValue - overall) / overall;
  const inGroup = (k: GeoChoroplethCounty) => !!active && (level === "region" ? k.region === active.region : k.id === active.id);

  const ranked = React.useMemo(() => [...counties].sort((a, b) => b.value - a.value).slice(0, 5), [counties]);

  const onKey = (event: React.KeyboardEvent, k: GeoChoroplethCounty) => {
    const delta: Record<string, [number, number]> = { ArrowRight: [1, 0], ArrowLeft: [-1, 0], ArrowDown: [0, 1], ArrowUp: [0, -1] };
    const step = delta[event.key];
    if (step) {
      event.preventDefault();
      // Nearest area in that direction by centre, preferring ones straight ahead.
      const here = shapes.find((x) => x.county.id === k.id);
      let best: GeoChoroplethCounty | undefined;
      let bestDist = Infinity;
      for (const { county: o, cx, cy } of shapes) {
        if (!here || o.id === k.id) continue;
        const dx = cx - here.cx;
        const dy = cy - here.cy;
        const along = dx * step[0] + dy * step[1];
        if (along <= 0) continue;
        const dist = along + 2 * Math.abs(dx * step[1] + dy * step[0]);
        if (dist < bestDist) {
          best = o;
          bestDist = dist;
        }
      }
      if (best) {
        setFocusId(best.id);
        refs.current.get(best.id)?.focus();
      }
    } else if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      select(selected === k.id ? null : k.id);
    } else if (event.key === "Escape") {
      select(null);
    }
  };

  const edges = Array.from({ length: STEPS + 1 }, (_, i) => min + (span / STEPS) * i);

  return (
    <div className={cn("grid min-w-0 gap-4 lg:grid-cols-[minmax(0,1fr)_17rem]", className)}>
      <div className="min-w-0 rounded-xl bg-muted/40 p-2">
        <svg
          viewBox={`0 0 ${viewBox[0]} ${viewBox[1]}`}
          role="group"
          aria-label={`Map of ${counties.length} ${unit.many} shaded by ${valueLabel.toLowerCase()}`}
          className="block h-auto w-full"
        >
          <g>
            {/* Picked areas draw last, so their outline is not covered by a neighbour. */}
            {[...shapes].sort((a, b) => Number(inGroup(a.county)) - Number(inGroup(b.county))).map(({ county: k, d }) => {
              const on = inGroup(k);
              return (
                <path
                  key={k.id}
                  ref={(node) => {
                    if (node) refs.current.set(k.id, node);
                    else refs.current.delete(k.id);
                  }}
                  d={d}
                  role="button"
                  tabIndex={focusId === k.id ? 0 : -1}
                  aria-pressed={selected === k.id}
                  aria-label={`${k.name}, ${formatValue(valueOf(k))}`}
                  fill={fillFor(bin(valueOf(k)))}
                  stroke={on ? `color-mix(in oklab, ${color} 68%, var(--color-foreground))` : "var(--color-card)"}
                  strokeWidth={on ? 2.5 : 1}
                  strokeLinejoin="round"
                  vectorEffect="non-scaling-stroke"
                  className="cursor-pointer outline-none transition-[fill] duration-200 focus-visible:[stroke:var(--color-foreground)] focus-visible:[stroke-width:3] motion-reduce:transition-none"
                  onPointerEnter={() => setHover(k.id)}
                  onPointerLeave={() => setHover(null)}
                  onFocus={() => {
                    setFocusId(k.id);
                    setHover(k.id);
                  }}
                  onBlur={() => setHover(null)}
                  onClick={() => select(selected === k.id ? null : k.id)}
                  onKeyDown={(e) => onKey(e, k)}
                />
              );
            })}
          </g>
          <path d={regionEdges} fill="none" stroke="var(--color-card)" strokeWidth={level === "region" ? 4 : 2.5} strokeLinecap="round" pointerEvents="none" />
          <g pointerEvents="none">
            {shapes
              .filter(({ county }) => county.flagship)
              .map(({ county, cx, cy }) => (
                <path
                  key={county.id}
                  d={`M${cx} ${cy - 8}L${cx + 8} ${cy}L${cx} ${cy + 8}L${cx - 8} ${cy}Z`}
                  fill="var(--color-foreground)"
                  stroke="var(--color-card)"
                  strokeWidth={1.5}
                />
              ))}
          </g>
        </svg>
      </div>

      <div className="flex min-w-0 flex-col gap-4 rounded-xl border border-border bg-card p-4 text-card-foreground">
        <div role="radiogroup" aria-label="Map level" className="grid grid-cols-2 gap-1 rounded-lg bg-muted p-1">
          {(["county", "region"] as const).map((option) => (
            <button
              key={option}
              type="button"
              role="radio"
              aria-checked={level === option}
              onClick={() => setLevel(option)}
              className={cn(
                "h-11 rounded-md px-2 text-xs font-medium capitalize outline-none transition-colors focus-visible:outline-2 focus-visible:outline-solid sm:h-8 motion-reduce:transition-none",
                level === option ? "bg-card text-foreground shadow-xs" : "text-muted-foreground hover:text-foreground",
              )}
            >
              {option === "county" ? unit.one : "region"}
            </button>
          ))}
        </div>

        <div aria-live="polite" className="min-h-[5.5rem]">
          <p className="text-xs text-muted-foreground">
            {active ? (level === "region" ? `${activeRegion?.name} region` : `${active.name}, ${activeRegion?.name}`) : `All ${unit.many}`}
          </p>
          <p className="mt-1 text-2xl font-semibold tabular-nums">{formatValue(Math.round(activeValue))}</p>
          <p className="text-xs text-muted-foreground">
            {valueLabel}
            {active ? (
              <>
                {" · "}
                <span className="text-foreground">
                  {diff >= 0 ? "+" : "−"}
                  {Math.abs(diff * 100).toFixed(1)}%
                </span>{" "}
                vs. all
              </>
            ) : null}
          </p>
        </div>

        <div>
          <p id={`${uid}-legend`} className="mb-2 text-xs font-medium">Legend</p>
          <div role="img" aria-labelledby={`${uid}-legend`} className="grid grid-cols-5 gap-px">
            {Array.from({ length: STEPS }, (_, i) => (
              <span key={i} className="h-3 first:rounded-l-sm last:rounded-r-sm" style={{ background: fillFor(i) }} />
            ))}
          </div>
          <div className="mt-1 flex justify-between text-[11px] tabular-nums text-muted-foreground">
            {edges.map((v, i) => (
              <span key={i}>{formatValue(Math.round(v))}</span>
            ))}
          </div>
          <p className="mt-2 flex items-center gap-1.5 text-[11px] text-muted-foreground">
            <svg aria-hidden="true" viewBox="0 0 12 12" className="size-3">
              <path d="M6 1L11 6L6 11L1 6Z" fill="var(--color-foreground)" />
            </svg>
            Flagship store
          </p>
        </div>

        <div>
          <p className="mb-1 text-xs font-medium">Top {unit.many}</p>
          <ul className="flex flex-col">
            {ranked.map((k) => (
              <li key={k.id}>
                <button
                  type="button"
                  aria-pressed={selected === k.id}
                  onClick={() => select(selected === k.id ? null : k.id)}
                  onPointerEnter={() => setHover(k.id)}
                  onPointerLeave={() => setHover(null)}
                  className={cn(
                    "flex h-11 w-full items-center gap-2 rounded-md px-2 text-left text-xs outline-none hover:bg-foreground/5 focus-visible:outline-2 focus-visible:outline-solid sm:h-8",
                    selected === k.id && "bg-foreground/10",
                  )}
                >
                  <span aria-hidden="true" className="size-2 shrink-0 rounded-sm" style={{ background: fillFor(bin(k.value)) }} />
                  <span className="truncate">{k.name}</span>
                  <span className="ml-auto font-medium tabular-nums">{formatValue(k.value)}</span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}

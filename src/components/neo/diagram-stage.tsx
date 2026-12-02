"use client";

import { IconCheck, IconPlayerPause, IconPlayerPlay } from "@tabler/icons-react";
import * as React from "react";

import { cn } from "@/lib/utils";

import { ChartCard, useLookColors, useSlotColors, type ChartCardLook, type ChartCardProps } from "./chart-card";

/**
 * neo/ui: what the moving diagrams share. They read in any of four directions, and turn to top to
 * bottom when too narrow for a sideways one. Wires join a dot on one node's edge to a dot on the
 * next; one beam travels a wire, and a used wire and its dots stay inked. Nodes take the standard
 * flowchart shapes, with rounded or sharp corners. A hatched node does not exist yet. The line under the picture
 * says what is happening, so it reads without watching the motion. The script runs only while the
 * diagram is on screen and not paused. Under reduced motion it never runs: the finished state is
 * drawn instead. It sits in a ChartCard and defaults to Prism. It takes every card look and the
 * visitor's palette, drawing wires, ticks, markers and beams in the look's colours. Plain is black
 * and white.
 */
export type DiagramMark = "on" | "done" | "dim" | "hatch";
export type DiagramDirection = "ltr" | "rtl" | "ttb" | "btt";
export type DiagramCorners = "rounded" | "sharp";
export type DiagramShape = "rect" | "pill" | "circle" | "diamond" | "cylinder" | "document" | "bubble" | "gate";

export interface DiagramWire {
  id: string;
  d: string;
  /** Colour of the beam on this wire. Defaults to the look's first colour. */
  color?: string;
  /** Where the wire meets each node, drawn as a dot. */
  start?: [number, number];
  end?: [number, number];
  /** A wide tube the beam runs inside, for a stream. */
  pipe?: boolean;
  /** Text on the wire, such as "Yes". */
  label?: string;
  labelAt?: [number, number];
  /** An arrowhead at the end, in place of the end dots: where it points and at what angle. */
  arrow?: { x: number; y: number; angle: number };
  /** Drawn dashed, as a reply or an unavailable path is. */
  dashed?: boolean;
  /** Colour of the resting wire. Defaults to the line colour. */
  tint?: string;
  /** Width of the resting wire. */
  weight?: number;
}

export interface DiagramSnapshot {
  marks?: Record<string, DiagramMark[]>;
  values?: Record<string, unknown>;
  step?: string;
  text?: string;
}

export interface DiagramBeamOptions {
  ms?: number;
  color?: string;
  /** Leave the wire inked behind the beam. Defaults to true. */
  ink?: boolean;
  /** Travel from the far end back to the start. */
  reverse?: boolean;
}

export interface DiagramRun {
  wait(ms: number): Promise<void>;
  beam(id: string, options?: DiagramBeamOptions): Promise<void>;
  say(text: string, step?: string): void;
  mark(id: string, ...marks: DiagramMark[]): void;
  unmark(id: string, ...marks: DiagramMark[]): void;
  ripple(id: string): void;
  set(key: string, value: unknown): void;
  get<T>(key: string): T;
  /** Fills `total` ticks under `key` over `ms`. */
  fill(key: string, total: number, ms: number): Promise<void>;
  /** Rolls a number under `key` from its current value to `to`. */
  count(key: string, to: number, ms?: number): Promise<void>;
}

interface DiagramState {
  marks: Record<string, DiagramMark[]>;
  values: Record<string, unknown>;
  pulses: Record<string, number>;
  step: string;
  text: string;
}

export interface UseDiagramOptions {
  /** The state each loop starts from. */
  initial: DiagramSnapshot;
  /** The finished state, drawn under reduced motion and before the first frame. */
  settled: DiagramSnapshot;
  /** One pass of the story. */
  script: (run: DiagramRun) => Promise<void>;
  /** Milliseconds to hold the finished state before looping. Defaults to 2400. */
  hold?: number;
  /** Wires left inked in the settled state. Defaults to every wire. */
  settledInk?: (id: string) => boolean;
  /** Which way it reads. Defaults to left to right. */
  direction?: DiagramDirection;
}

const STOP = Symbol("diagram-stop");
const EASE = "cubic-bezier(.45,0,.35,1)";

const fromSnapshot = (snapshot: DiagramSnapshot): DiagramState => ({
  marks: snapshot.marks ?? {},
  values: snapshot.values ?? {},
  pulses: {},
  step: snapshot.step ?? "",
  text: snapshot.text ?? "",
});

export interface DiagramController {
  state: DiagramState;
  reduced: boolean;
  paused: boolean;
  setPaused: (paused: boolean) => void;
  /** Drops the current pass and starts another, after a viewer picks something. */
  restart: () => void;
  /** The direction it reads in now: a sideways one turns to top to bottom when too narrow. */
  flow: DiagramDirection;
  /** True when it reads top to bottom or bottom to top. */
  vertical: boolean;
  /** True when the card is narrow, as on a phone. */
  narrow: boolean;
  setNarrow: (narrow: boolean) => void;
  rootRef: React.RefObject<HTMLDivElement | null>;
  registerWire: (id: string, part: "ink" | "beam", element: SVGPathElement | null) => void;
  registerPort: (id: string, end: "start" | "end", element: SVGCircleElement | null) => void;
  applyInk: () => void;
}

export function useDiagram({ initial, settled, script, hold = 2400, settledInk, direction = "ltr" }: UseDiagramOptions): DiagramController {
  const [state, setState] = React.useState<DiagramState>(() => fromSnapshot(settled));
  const [reduced, setReduced] = React.useState(false);
  const [paused, setPausedState] = React.useState(false);
  const [narrow, setNarrow] = React.useState(false);
  const flow: DiagramDirection = narrow && (direction === "ltr" || direction === "rtl") ? "ttb" : direction;
  const ports = React.useRef(new Map<string, { start?: SVGCircleElement; end?: SVGCircleElement }>());
  const rootRef = React.useRef<HTMLDivElement | null>(null);
  const wires = React.useRef(new Map<string, { ink?: SVGPathElement; beam?: SVGPathElement }>());
  const latest = React.useRef({ initial, script, hold, settledInk });
  latest.current = { initial, script, hold, settledInk };
  const stateRef = React.useRef(state);
  stateRef.current = state;
  const generation = React.useRef(0);
  const visible = React.useRef(false);
  const pausedRef = React.useRef(false);
  const waiters = React.useRef<Array<() => void>>([]);
  const running = React.useRef(new Set<Animation>());

  const wake = React.useCallback(() => {
    const pending = waiters.current;
    waiters.current = [];
    pending.forEach((resolve) => resolve());
  }, []);

  const update = React.useCallback((change: (current: DiagramState) => DiagramState) => {
    stateRef.current = change(stateRef.current);
    setState(stateRef.current);
  }, []);

  const registerWire = React.useCallback((id: string, part: "ink" | "beam", element: SVGPathElement | null) => {
    const entry = wires.current.get(id) ?? {};
    if (element) entry[part] = element;
    else delete entry[part];
    wires.current.set(id, entry);
  }, []);

  const registerPort = React.useCallback((id: string, end: "start" | "end", element: SVGCircleElement | null) => {
    const entry = ports.current.get(id) ?? {};
    if (element) entry[end] = element;
    else delete entry[end];
    ports.current.set(id, entry);
  }, []);

  const applyInk = React.useCallback(() => {
    const keep = latest.current.settledInk;
    wires.current.forEach((wire, id) => {
      const inked = !keep || keep(id);
      if (wire.ink) wire.ink.style.strokeDashoffset = inked ? "0" : "1";
      const port = ports.current.get(id);
      port?.start?.toggleAttribute("data-lit", inked);
      port?.end?.toggleAttribute("data-lit", inked);
    });
  }, []);

  React.useEffect(() => {
    const isReduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    setReduced(isReduced);
    applyInk();
    if (isReduced) return;
    let alive = true;
    const root = rootRef.current;
    const observer = new IntersectionObserver(
      ([entry]) => {
        visible.current = entry?.isIntersecting ?? false;
        wake();
      },
      { threshold: 0.15 },
    );
    if (root) observer.observe(root);

    const gate = async (pass: number) => {
      while (!visible.current || pausedRef.current) {
        if (pass !== generation.current) throw STOP;
        await new Promise<void>((resolve) => waiters.current.push(resolve));
      }
      if (pass !== generation.current) throw STOP;
    };

    const runFor = (pass: number): DiagramRun => {
      const wait = async (ms: number) => {
        let left = ms;
        while (left > 0) {
          await gate(pass);
          const slice = Math.min(left, 80);
          await new Promise((resolve) => setTimeout(resolve, slice));
          left -= slice;
        }
        await gate(pass);
      };
      return {
        wait,
        async beam(id, { ms = 600, color, ink = true, reverse = false } = {}) {
          await gate(pass);
          // Held locally: a look change can remount the wires while this beam is in flight.
          const { beam, ink: inked } = wires.current.get(id) ?? {};
          const port = ports.current.get(id);
          const [leaving, arriving] = reverse ? [port?.end, port?.start] : [port?.start, port?.end];
          if (!beam || !inked) return;
          if (color) beam.style.stroke = color;
          beam.style.opacity = "1";
          leaving?.setAttribute("data-lit", "");
          const timing = { duration: ms * 1.25, easing: EASE, fill: "forwards" as const };
          const travel = beam.animate(
            [{ strokeDashoffset: reverse ? -1 : 0.1 }, { strokeDashoffset: reverse ? 0.1 : -1 }],
            timing,
          );
          const trail = ink
            ? inked.animate([{ strokeDashoffset: reverse ? -1 : 1 }, { strokeDashoffset: 0 }], timing)
            : null;
          running.current.add(travel);
          if (trail) running.current.add(trail);
          if (pausedRef.current) {
            travel.pause();
            trail?.pause();
          }
          await travel.finished.catch(() => undefined);
          beam.style.opacity = "0";
          travel.cancel();
          running.current.delete(travel);
          arriving?.setAttribute("data-lit", "");
          if (trail) {
            inked.style.strokeDashoffset = "0";
            trail.cancel();
            running.current.delete(trail);
          } else {
            // A wire that does not stay inked lets its dots go out again.
            setTimeout(() => {
              leaving?.removeAttribute("data-lit");
              arriving?.removeAttribute("data-lit");
            }, 420);
          }
          if (pass !== generation.current) throw STOP;
        },
        say: (text, step = "") => update((current) => ({ ...current, text, step })),
        mark: (id, ...marks) =>
          update((current) => ({
            ...current,
            marks: { ...current.marks, [id]: [...new Set([...(current.marks[id] ?? []), ...marks])] },
          })),
        unmark: (id, ...marks) =>
          update((current) => ({
            ...current,
            marks: { ...current.marks, [id]: (current.marks[id] ?? []).filter((mark) => !marks.includes(mark)) },
          })),
        ripple: (id) =>
          update((current) => ({ ...current, pulses: { ...current.pulses, [id]: (current.pulses[id] ?? 0) + 1 } })),
        set: (key, value) => update((current) => ({ ...current, values: { ...current.values, [key]: value } })),
        get: <T,>(key: string) => stateRef.current.values[key] as T,
        async fill(key, total, ms) {
          for (let tick = 1; tick <= total; tick++) {
            await wait(ms / total);
            update((current) => ({ ...current, values: { ...current.values, [key]: tick } }));
          }
        },
        async count(key, to, ms = 420) {
          const from = (stateRef.current.values[key] as number) ?? 0;
          const start = performance.now();
          await new Promise<void>((resolve) => {
            const frame = (now: number) => {
              if (pass !== generation.current) return resolve();
              const progress = Math.min(1, (now - start) / ms);
              const value = Math.round(from + (to - from) * (1 - (1 - progress) ** 3));
              update((current) => ({ ...current, values: { ...current.values, [key]: value } }));
              if (progress < 1) requestAnimationFrame(frame);
              else resolve();
            };
            requestAnimationFrame(frame);
          });
        },
      };
    };

    const loop = async () => {
      while (alive) {
        const pass = ++generation.current;
        try {
          await gate(pass);
          update(() => fromSnapshot(latest.current.initial));
          wires.current.forEach((wire) => {
            if (wire.ink) wire.ink.style.strokeDashoffset = "1";
          });
          ports.current.forEach((port) => {
            port.start?.removeAttribute("data-lit");
            port.end?.removeAttribute("data-lit");
          });
          const run = runFor(pass);
          await latest.current.script(run);
          await run.wait(latest.current.hold);
        } catch (error) {
          if (error !== STOP) throw error;
        }
      }
    };
    void loop();

    return () => {
      alive = false;
      generation.current++;
      observer.disconnect();
      wake();
      running.current.forEach((animation) => animation.cancel());
      running.current.clear();
    };
  }, [applyInk, update, wake]);

  const setPaused = React.useCallback(
    (next: boolean) => {
      pausedRef.current = next;
      setPausedState(next);
      running.current.forEach((animation) => (next ? animation.pause() : animation.play()));
      wake();
    },
    [wake],
  );

  const restart = React.useCallback(() => {
    generation.current++;
    wake();
  }, [wake]);

  return { state, reduced, paused, setPaused, restart, flow, vertical: flow === "ttb" || flow === "btt", narrow, setNarrow, rootRef, registerWire, registerPort, applyInk };
}

const DiagramContext = React.createContext<{ diagram: DiagramController; layout: DiagramLayout } | null>(null);

function useController() {
  const context = React.useContext(DiagramContext);
  if (!context) throw new Error("Diagram parts must sit inside DiagramStage.");
  return context;
}

export interface DiagramBox {
  id: string;
  w: number;
  h: number;
  /** Takes every wire at one dot, as a diamond's points must. */
  single?: boolean;
}
export interface DiagramLayout {
  width: number;
  height: number;
  vertical: boolean;
  boxes: Record<string, { x: number; y: number; w: number; h: number; single?: boolean }>;
}

/** Places columns along `flow`, first to last, each centred on the other axis. */
export function layoutColumns(
  columns: DiagramBox[][],
  options: { flow?: DiagramDirection; gap?: number; itemGap?: number; gaps?: number[]; pad?: number } = {},
): DiagramLayout {
  const { flow = "ltr" } = options;
  const vertical = flow === "ttb" || flow === "btt";
  const { gap = vertical ? 44 : 68, itemGap = 10, gaps = [], pad = 12 } = options;
  const along = (box: DiagramBox) => (vertical ? box.h : box.w);
  const across = (box: DiagramBox) => (vertical ? box.w : box.h);
  const spanOf = (column: DiagramBox[], index: number) =>
    column.reduce((sum, box) => sum + across(box), 0) + (column.length - 1) * (gaps[index] ?? itemGap);
  const crossSize = Math.max(...columns.map(spanOf)) + pad * 2;
  const boxes: DiagramLayout["boxes"] = {};
  let cursor = pad;
  columns.forEach((column, index) => {
    const size = Math.max(...column.map(along));
    let offset = (crossSize - spanOf(column, index)) / 2;
    for (const box of column) {
      const main = cursor + size / 2;
      const cross = offset + across(box) / 2;
      boxes[box.id] = { x: vertical ? cross : main, y: vertical ? main : cross, w: box.w, h: box.h, single: box.single };
      offset += across(box) + (gaps[index] ?? itemGap);
    }
    cursor += size + gap;
  });
  const mainSize = cursor - gap + pad;
  const width = vertical ? crossSize : mainSize;
  const height = vertical ? mainSize : crossSize;
  for (const box of Object.values(boxes)) {
    if (flow === "rtl") box.x = width - box.x;
    if (flow === "btt") box.y = height - box.y;
  }
  return { width, height, vertical, boxes };
}

export interface DiagramLink {
  id: string;
  from: string;
  to: string;
  color?: string;
  pipe?: boolean;
  label?: string;
}

/**
 * Joins boxes with soft curves, square elbows or straight lines. A node with room gives each wire its own dot, ordered so wires do
 * not cross; a small node takes them all at one dot.
 */
export function linkWires({ boxes, vertical }: DiagramLayout, links: DiagramLink[], style: "curve" | "elbow" | "straight" = "curve"): DiagramWire[] {
  const sideOf = (link: DiagramLink) => {
    const a = boxes[link.from]!;
    const b = boxes[link.to]!;
    const forward = vertical ? b.y > a.y : b.x > a.x;
    return { a, b, forward };
  };
  const groups = new Map<string, Array<{ link: DiagramLink; other: number }>>();
  const add = (node: string, face: string, link: DiagramLink, other: number) => {
    const key = `${node}:${face}`;
    groups.set(key, [...(groups.get(key) ?? []), { link, other }]);
  };
  for (const link of links) {
    const { a, b, forward } = sideOf(link);
    add(link.from, forward ? "out" : "in", link, vertical ? b.x : b.y);
    add(link.to, forward ? "in" : "out", link, vertical ? a.x : a.y);
  }
  const portOffset = (node: string, face: string, link: DiagramLink) => {
    const group = [...(groups.get(`${node}:${face}`) ?? [])].sort((p, q) => p.other - q.other);
    const box = boxes[node]!;
    const side = vertical ? box.w : box.h;
    if (box.single || group.length < 2 || side < group.length * 16 + 12) return 0;
    const step = Math.min(20, side / (group.length + 1));
    const index = group.findIndex((item) => item.link.id === link.id);
    return (index - (group.length - 1) / 2) * step;
  };
  return links.map((link) => {
    const { a, b, forward } = sideOf(link);
    const direction = forward ? 1 : -1;
    const startOffset = portOffset(link.from, forward ? "out" : "in", link);
    const endOffset = portOffset(link.to, forward ? "in" : "out", link);
    const start: [number, number] = vertical ? [a.x + startOffset, a.y + (direction * a.h) / 2] : [a.x + (direction * a.w) / 2, a.y + startOffset];
    const end: [number, number] = vertical ? [b.x + endOffset, b.y - (direction * b.h) / 2] : [b.x - (direction * b.w) / 2, b.y + endOffset];
    const middle = vertical ? (start[1] + end[1]) / 2 : (start[0] + end[0]) / 2;
    const [x1, y1] = start;
    const [x2, y2] = end;
    let d = `M${x1} ${y1}L${x2} ${y2}`;
    if (style === "curve") {
      d = vertical ? `M${x1} ${y1}C${x1} ${middle} ${x2} ${middle} ${x2} ${y2}` : `M${x1} ${y1}C${middle} ${y1} ${middle} ${y2} ${x2} ${y2}`;
    } else if (style === "elbow" && (vertical ? Math.abs(x1 - x2) > 1 : Math.abs(y1 - y2) > 1)) {
      const along = Math.sign((vertical ? y2 - y1 : x2 - x1) || 1);
      const across = Math.sign(vertical ? x2 - x1 : y2 - y1);
      const r = Math.min(8, Math.abs(vertical ? x2 - x1 : y2 - y1) / 2, Math.abs(vertical ? y2 - y1 : x2 - x1) / 2);
      d = vertical
        ? `M${x1} ${y1}V${middle - along * r}Q${x1} ${middle} ${x1 + across * r} ${middle}H${x2 - across * r}Q${x2} ${middle} ${x2} ${middle + along * r}V${y2}`
        : `M${x1} ${y1}H${middle - along * r}Q${middle} ${y1} ${middle} ${y1 + across * r}V${y2 - across * r}Q${middle} ${y2} ${middle + along * r} ${y2}H${x2}`;
    }
    const labelAt: [number, number] = vertical ? [x2, (middle + y2) / 2] : [(middle + x2) / 2, y2];
    return { id: link.id, d, color: link.color, start, end, pipe: link.pipe, label: link.label, labelAt };
  });
}

/** Centres spaced evenly from `first`. */
export function spreadAcross(count: number, step: number, first: number) {
  return Array.from({ length: count }, (_, index) => first + index * step);
}

/** The arrowhead for a wire that arrives at (x, y) coming from (fromX, fromY). */
export function arrowAt(fromX: number, fromY: number, x: number, y: number) {
  return { x, y, angle: (Math.atan2(y - fromY, x - fromX) * 180) / Math.PI };
}

/** Where a straight line from a box's centre towards a point leaves the box. */
export function edgeOf(box: { x: number; y: number; w: number; h: number }, towards: { x: number; y: number }): [number, number] {
  const dx = towards.x - box.x;
  const dy = towards.y - box.y;
  const scale = Math.min(dx ? box.w / 2 / Math.abs(dx) : Infinity, dy ? box.h / 2 / Math.abs(dy) : Infinity);
  return [box.x + dx * scale, box.y + dy * scale];
}

/** What every diagram takes for its card: heading, look and colour. */
export interface DiagramSurfaceProps extends Omit<ChartCardProps, "children" | "value" | "format" | "currency" | "maximumFractionDigits" | "suffix" | "animateValue" | "delta" | "deltaLabel" | "invertDelta" | "periods" | "period" | "onPeriodChange" | "footer"> {
  look?: ChartCardLook;
  /** Any CSS colour. Ignored by the looks that keep their own colours. */
  accent?: string;
  /** Which way it reads. Defaults to left to right. */
  direction?: DiagramDirection;
  /** Rectangles with curved or sharp corners. Defaults to rounded. */
  corners?: DiagramCorners;
}

export interface DiagramStageProps extends DiagramSurfaceProps {
  diagram: DiagramController;
  /** Says what the picture shows, for screen readers. */
  label: string;
  wires: DiagramWire[];
  layout: DiagramLayout;
  /** Set when the picture holds controls, so they stay reachable. */
  interactive?: boolean;
  children: React.ReactNode;
}

/** A stroke width that stays this many pixels on screen whatever the stage's scale. */
const linePx = (width: number) => `calc(${width}px * var(--diagram-px, 1))`;

const HATCH = "repeating-linear-gradient(135deg, transparent 0 4px, var(--diagram-line) 4px 5px)";

function DiagramStage({
  diagram,
  label,
  wires,
  layout,
  interactive = false,
  look = "prism",
  accent = "var(--color-chart-1)",
  corners = "rounded",
  direction: _direction,
  style,
  children,
  ...props
}: DiagramStageProps) {
  const box = React.useRef<HTMLDivElement | null>(null);
  const stage = React.useRef<HTMLDivElement | null>(null);
  const { state, reduced, paused, setPaused, setNarrow, rootRef, registerWire, registerPort } = diagram;
  const { width, height } = layout;
  const colors = useLookColors(look, accent);
  // Plain is black and white, unless the visitor's own palette is on.
  const inColour = useSlotColors(look) || look !== "plain";
  const grey = (share: number) => `color-mix(in oklab, var(--color-foreground) ${share}%, var(--color-card))`;
  // Solid's card is a darkened fill with a transparent --color-card, so nodes need their own to hide wires.
  const solidNode = `color-mix(in oklab, ${colors.accent} 50%, #0b1220)`;
  const tones = {
    "--diagram-main": inColour ? colors.main : "var(--color-foreground)",
    "--diagram-1": inColour ? colors.series[0] : "var(--color-foreground)",
    "--diagram-2": inColour ? colors.series[1] : grey(78),
    "--diagram-3": inColour ? colors.series[2] : grey(68),
    "--diagram-4": inColour ? colors.series[3] : grey(88),
    "--diagram-line": "color-mix(in oklab, var(--color-foreground) 30%, transparent)",
    "--diagram-wire": "color-mix(in oklab, var(--color-foreground) 16%, transparent)",
    "--diagram-used": "color-mix(in oklab, var(--diagram-main) 40%, transparent)",
    "--diagram-floor": "color-mix(in oklab, var(--color-foreground) 3.5%, transparent)",
    "--diagram-wash": "color-mix(in oklab, var(--diagram-main) 16%, transparent)",
    "--diagram-node": look === "solid" ? solidNode : "var(--color-card)",
    "--diagram-on-main": look === "solid" ? solidNode : "var(--color-card)",
    "--diagram-radius": corners === "sharp" ? "0px" : "8px",
  } as React.CSSProperties;

  React.useEffect(() => {
    const element = box.current;
    if (!element) return;
    const apply = (size: number) => {
      // A preview in a list fits its tile both ways; elsewhere the width decides.
      const scale = element.closest("[inert]") ? Math.min(size / width, 190 / height) : Math.min(size / width, 1.3);
      // Lines keep their width whatever the scale.
      stage.current?.style.setProperty("--diagram-px", String(1 / scale));
      if (stage.current) stage.current.style.transform = `translateX(${(size - width * scale) / 2}px) scale(${scale})`;
      element.style.height = `${height * scale}px`;
      // A preview in a list stays in its full layout and scales down, so the whole picture shows.
      setNarrow(size < 470 && !element.closest("[inert]"));
    };
    apply(element.clientWidth);
    const observer = new ResizeObserver(([entry]) => entry && apply(entry.contentRect.width));
    observer.observe(element);
    return () => observer.disconnect();
  }, [width, height, setNarrow]);

  return (
    <DiagramContext.Provider value={{ diagram, layout }}>
      <div ref={rootRef} data-slot="diagram" data-corners={corners} className="mx-auto w-full min-w-0 max-w-[820px]">
        <style href="neo-diagram" precedence="default">
          {`@keyframes neo-diagram-ring{from{opacity:.45;inset:-1px}to{opacity:0;inset:-9px}}@keyframes neo-diagram-in{from{opacity:0;transform:translateY(-6px)}to{opacity:1;transform:none}}`}
        </style>
        <ChartCard
          look={look}
          accent={accent}
          style={{ ...tones, ...style }}
          footer={
            <div className="flex w-full items-center gap-2.5">
              <p data-slot="diagram-step" aria-hidden="true" className="min-w-0 flex-1 font-mono text-[11.5px] leading-snug text-muted-foreground tabular-nums">
                {state.step ? <span className="mr-1.5 font-medium text-foreground">{state.step}</span> : null}
                {state.text}
              </p>
              {reduced ? null : (
                <button
                  type="button"
                  aria-label={paused ? "Play animation" : "Pause animation"}
                  onClick={() => setPaused(!paused)}
                  className="inline-flex size-7 shrink-0 cursor-pointer items-center justify-center rounded-md border border-[var(--diagram-line)] bg-[var(--diagram-node)] text-foreground outline-none hover:border-[var(--diagram-main)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-solid focus-visible:outline-ring [&>svg]:size-3.5"
                >
                  {paused ? <IconPlayerPlay aria-hidden="true" /> : <IconPlayerPause aria-hidden="true" />}
                </button>
              )}
            </div>
          }
          {...props}
        >
          {/* Bleeds to the card's edge on a phone, where every pixel of width keeps the text readable. */}
          <div ref={box} className="relative -mx-5 overflow-hidden bg-[var(--diagram-floor)] @lg/chart-card:mx-0 @lg/chart-card:rounded-xl">
            <div
              ref={stage}
              role={interactive ? "group" : "img"}
              aria-label={label}
              className="absolute top-0 left-0 origin-top-left text-[11px] leading-[1.3]"
              style={{ width, height }}
            >
              <svg aria-hidden="true" viewBox={`0 0 ${width} ${height}`} className="absolute inset-0 size-full overflow-visible">
                {wires.map((wire) => (
                  <g key={wire.id} fill="none" strokeLinecap="round">
                    <path
                      data-slot="diagram-wire"
                      d={wire.d}
                      stroke={wire.pipe ? "color-mix(in oklab, var(--color-foreground) 10%, transparent)" : wire.tint ? `color-mix(in oklab, ${wire.tint} 40%, transparent)` : "var(--diagram-wire)"}
                      strokeDasharray={wire.dashed ? "4 4" : undefined}
                      style={{ strokeWidth: linePx(wire.pipe ? 6 : (wire.weight ?? 1)) }}
                    />
                    <path
                      ref={(element) => registerWire(wire.id, "ink", element)}
                      data-slot="diagram-ink"
                      d={wire.d}
                      pathLength={1}
                      stroke="var(--diagram-used)"
                      strokeDasharray="1 1"
                      strokeDashoffset={1}
                      strokeLinecap="butt"
                      style={{ strokeWidth: linePx(1.25) }}
                    />
                    <path
                      ref={(element) => registerWire(wire.id, "beam", element)}
                      d={wire.d}
                      pathLength={1}
                      stroke={wire.color ?? "var(--diagram-1)"}
                      style={{ strokeWidth: linePx(wire.pipe ? 3 : 1.5) }}
                      strokeDasharray=".1 1.1"
                      strokeDashoffset={0.1}
                      opacity={0}
                    />
                  </g>
                ))}
              </svg>
              {children}
              {/* Above the nodes, so each dot sits on the node's edge. */}
              <svg aria-hidden="true" viewBox={`0 0 ${width} ${height}`} className="pointer-events-none absolute inset-0 size-full overflow-visible">
                {wires.flatMap((wire) =>
                  (["start", "end"] as const).map((end) => {
                    const point = wire.pipe || wire.arrow ? undefined : wire[end];
                    return point ? (
                      <circle
                        key={`${wire.id}:${end}`}
                        ref={(element) => registerPort(wire.id, end, element)}
                        data-slot="diagram-port"
                        cx={point[0]}
                        cy={point[1]}
                        r={2.5}
                        style={{ strokeWidth: linePx(1) }}
                        className="fill-[var(--diagram-node)] stroke-[var(--diagram-line)] transition-[fill,stroke] duration-200 data-lit:fill-[var(--diagram-main)] data-lit:stroke-[var(--diagram-main)]"
                      />
                    ) : null;
                  }),
                )}
                {wires.map((wire) =>
                  wire.arrow ? (
                    <path
                      key={`${wire.id}:arrow`}
                      d="M-6 -3.5L0 0L-6 3.5"
                      fill="none"
                      stroke={wire.tint ? `color-mix(in oklab, ${wire.tint} 55%, transparent)` : "color-mix(in oklab, var(--color-foreground) 40%, transparent)"}
                      style={{ strokeWidth: linePx(1) }}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      transform={`translate(${wire.arrow.x} ${wire.arrow.y}) rotate(${wire.arrow.angle})`}
                    />
                  ) : null,
                )}
              </svg>
              {wires.map((wire) =>
                wire.label && wire.labelAt ? (
                  <span
                    key={wire.id}
                    className="absolute -translate-x-1/2 -translate-y-1/2 rounded-md bg-[var(--diagram-node)] px-1.5 py-px text-[10px] font-semibold shadow-[0_0_0_1px_var(--diagram-line)]"
                    style={{ left: wire.labelAt[0], top: wire.labelAt[1] }}
                  >
                    {wire.label}
                  </span>
                ) : null,
              )}
            </div>
          </div>
        </ChartCard>
      </div>
    </DiagramContext.Provider>
  );
}

export interface DiagramNodeProps extends Omit<React.ComponentProps<"div">, "id"> {
  id: string;
  shape?: DiagramShape;
}

/** Outlines for the shapes CSS cannot draw with a border. */
function shapePath(shape: DiagramShape, w: number, h: number, radius: number) {
  const [l, t, r, b] = [1, 1, w - 1, h - 1];
  if (shape === "diamond") return `M${w / 2} ${t}L${r} ${h / 2}L${w / 2} ${b}L${l} ${h / 2}Z`;
  if (shape === "cylinder") return `M${l} 9C${l} 3 ${r} 3 ${r} 9V${b - 8}C${r} ${b} ${l} ${b} ${l} ${b - 8}ZM${l} 9C${l} 15 ${r} 15 ${r} 9`;
  if (shape === "document") return `M${l} ${t + radius / 2}Q${l} ${t} ${l + radius / 2} ${t}H${r - 12}L${r} ${t + 12}V${b - 6}Q${(w * 3) / 4} ${b - 14} ${w / 2} ${b - 6}T${l} ${b - 6}ZM${r - 12} ${t}V${t + 12}H${r}`;
  // A gate with its point towards where things come from.
  if (shape === "gate") return `M${l} ${h / 2}L${w * 0.42} ${t}H${r}V${b}H${w * 0.42}Z`;
  // A speech bubble with its tail at the lower left.
  const e = b - 8;
  return `M${l + radius} ${t}H${r - radius}Q${r} ${t} ${r} ${t + radius}V${e - radius}Q${r} ${e} ${r - radius} ${e}H${l + 28}L${l + 16} ${b}V${e}H${l + radius}Q${l} ${e} ${l} ${e - radius}V${t + radius}Q${l} ${t} ${l + radius} ${t}Z`;
}

function DiagramNode({ id, shape = "rect", className, style, children, ...props }: DiagramNodeProps) {
  const {
    diagram: { state, flow },
    layout,
  } = useController();
  const box = layout.boxes[id];
  const marks = state.marks[id] ?? [];
  const pulse = state.pulses[id] ?? 0;
  const hatch = marks.includes("hatch");
  const dim = marks.includes("dim");
  const on = marks.includes("on");
  const drawn = shape === "diamond" || shape === "cylinder" || shape === "document" || shape === "bubble" || shape === "gate";
  const turn = box && shape === "gate" ? { ltr: "", rtl: `scale(-1 1) translate(${-box.w} 0)`, ttb: `rotate(90 ${box.w / 2} ${box.h / 2})`, btt: `rotate(-90 ${box.w / 2} ${box.h / 2})` }[flow] : "";
  const patternId = React.useId();
  return (
    <div
      data-slot="diagram-node"
      data-node={id}
      data-shape={shape}
      data-state={marks.join(" ") || undefined}
      className={cn(
        "absolute -translate-x-1/2 -translate-y-1/2 px-2 py-1.5 text-foreground transition-[border-color,background-color,color,box-shadow,opacity] duration-200",
        !drawn && "border border-[var(--diagram-line)] bg-[var(--diagram-node)] shadow-[0_1px_2px_rgb(15_23_42/0.07),0_8px_18px_-8px_rgb(15_23_42/0.2)] dark:shadow-[0_1px_2px_rgb(0_0_0/0.4),0_10px_22px_-10px_rgb(0_0_0/0.7)]",
        !drawn && (shape === "circle" ? "rounded-full" : shape === "pill" ? "rounded-(--radius-pill)" : "rounded-[var(--diagram-radius)]"),
        !drawn && on && "border-[var(--diagram-main)]",
        !drawn && (hatch || dim) && "border-dashed shadow-none dark:shadow-none",
        (hatch || dim) && "text-muted-foreground",
        !drawn && dim && "bg-transparent",
        className,
      )}
      style={{ left: box?.x, top: box?.y, width: box?.w, height: box?.h, borderWidth: drawn ? undefined : linePx(1), backgroundImage: hatch && !drawn ? HATCH : undefined, ...style }}
      {...props}
    >
      {drawn && box ? (
        <svg
          aria-hidden="true"
          viewBox={`0 0 ${box.w} ${box.h}`}
          className={cn("absolute inset-0 -z-10 size-full overflow-visible", !hatch && !dim && "drop-shadow-[0_6px_8px_rgb(15_23_42/0.14)]")}
        >
          <defs>
            <pattern id={patternId} width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
              <rect width="1" height="5" fill="var(--diagram-line)" />
            </pattern>
          </defs>
          <g transform={turn}>
          <path d={shapePath(shape, box.w, box.h, shape === "bubble" ? 8 : 4)} fill={dim ? "transparent" : "var(--diagram-node)"} />
          {hatch ? <path d={shapePath(shape, box.w, box.h, 4)} fill={`url(#${patternId})`} /> : null}
          <path
            d={shapePath(shape, box.w, box.h, shape === "bubble" ? 8 : 4)}
            fill="none"
            stroke={on ? "var(--diagram-main)" : "var(--diagram-line)"}
            strokeDasharray={hatch || dim ? "4 3" : undefined}
            className="transition-[stroke] duration-200"
            style={{ strokeWidth: linePx(1) }}
          />
          </g>
        </svg>
      ) : null}
      {children}
      {pulse ? (
        <span
          key={pulse}
          aria-hidden="true"
          className={cn(
            "pointer-events-none absolute border border-[var(--diagram-main)] opacity-0 motion-reduce:hidden",
            shape === "circle" ? "rounded-full" : shape === "pill" ? "rounded-(--radius-pill)" : "rounded-[var(--diagram-radius)]",
          )}
          style={{ animation: "neo-diagram-ring 700ms cubic-bezier(.2,0,0,1)" }}
        />
      ) : null}
      {marks.includes("done") ? (
        <span aria-hidden="true" className="absolute -top-1.5 -right-1.5 grid size-[13px] place-items-center rounded-full bg-[var(--diagram-main)] text-[var(--diagram-on-main)] [&>svg]:size-2">
          <IconCheck stroke={3} />
        </span>
      ) : null}
    </div>
  );
}

/** A coloured tile for a node's icon. `tone` picks one of the look's colours. */
function DiagramIcon({ tone = 0, className, children }: { tone?: number; className?: string; children?: React.ReactNode }) {
  const color = `var(--diagram-${(tone % 4) + 1})`;
  return (
    <span
      aria-hidden="true"
      className={cn("grid size-[24px] shrink-0 place-items-center rounded-[calc(var(--diagram-radius)*0.75)] [&>svg]:size-[15px]", className)}
      style={{ color, background: `color-mix(in oklab, ${color} 16%, var(--diagram-node))` }}
    >
      {children}
    </span>
  );
}

/** The usual node: icon tile, title and a line under it, stacked when `stacked`. */
function DiagramCard({
  id,
  icon,
  tone,
  title,
  meta,
  stacked = false,
  shape,
  className,
}: {
  id: string;
  shape?: DiagramShape;
  icon?: React.ReactNode;
  tone?: number;
  title: React.ReactNode;
  meta?: React.ReactNode;
  stacked?: boolean;
  className?: string;
}) {
  return (
    <DiagramNode id={id} shape={shape} className={cn("flex items-center gap-2", stacked && "flex-col justify-center gap-1 text-center", className)}>
      {icon ? (
        <DiagramIcon tone={tone}>{icon}</DiagramIcon>
      ) : null}
      <span className="min-w-0">
        <DiagramTitle>{title}</DiagramTitle>
        {meta !== undefined ? <DiagramMeta>{meta}</DiagramMeta> : null}
      </span>
    </DiagramNode>
  );
}

function DiagramTitle({ className, ...props }: React.ComponentProps<"div">) {
  return <div className={cn("text-[11.5px] font-semibold whitespace-nowrap", className)} {...props} />;
}

function DiagramMeta({ className, ...props }: React.ComponentProps<"div">) {
  return <div className={cn("text-[10.5px] whitespace-nowrap text-muted-foreground tabular-nums", className)} {...props} />;
}

function DiagramTicks({ value, total, className }: { value: number; total: number; className?: string }) {
  return (
    <div className={cn("mt-1 flex justify-center gap-0.5", className)}>
      {Array.from({ length: total }, (_, index) => (
        <i key={index} className={cn("block h-1.5 w-1 rounded-[1px] transition-colors duration-100", index < value ? "bg-[var(--diagram-main)]" : "bg-[var(--diagram-line)]")} />
      ))}
    </div>
  );
}

/** The look's colours for beams and swatches, in order. */
const diagramTones = ["var(--diagram-1)", "var(--diagram-2)", "var(--diagram-3)", "var(--diagram-4)"];

export { DiagramCard, DiagramIcon, DiagramMeta, DiagramNode, DiagramStage, DiagramTicks, DiagramTitle, diagramTones };

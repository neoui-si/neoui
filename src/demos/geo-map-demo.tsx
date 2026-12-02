import { useEffect, useMemo, useState, type CSSProperties } from "react";
import { IconPlant2 } from "@tabler/icons-react";
import { ChartCard, deepFill, lightInkOn, useLookColors, useSlotColors, type ChartCardLook } from "@/components/neo/chart-card";
import {
  GeoMap,
  type GeoMapArc,
  type GeoMapPoint,
} from "@/components/neo/geo-map";
import { LookDemo } from "./_look-demo";

// A small seeded generator keeps the first render identical on every visit.
function seeded(seed: number) {
  return () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };
}

type Depot = GeoMapPoint & { base: number };

const depots: Depot[] = [
  {
    id: "sfo",
    label: "San Francisco",
    description: "SFO",
    lat: 37.62,
    lng: -122.38,
    base: 612,
  },
  {
    id: "dfw",
    label: "Dallas",
    description: "DFW",
    lat: 32.9,
    lng: -97.04,
    base: 384,
  },
  {
    id: "jfk",
    label: "New York",
    description: "JFK",
    lat: 40.64,
    lng: -73.78,
    base: 846,
  },
  {
    id: "gru",
    label: "São Paulo",
    description: "GRU",
    lat: -23.43,
    lng: -46.47,
    base: 338,
    status: "warn",
  },
  {
    id: "lhr",
    label: "London",
    description: "LHR",
    lat: 51.47,
    lng: -0.45,
    base: 793,
  },
  {
    id: "ams",
    label: "Amsterdam",
    description: "AMS",
    lat: 52.31,
    lng: 4.76,
    base: 461,
  },
  {
    id: "fra",
    label: "Frankfurt",
    description: "FRA",
    lat: 50.03,
    lng: 8.57,
    base: 689,
  },
  {
    id: "jnb",
    label: "Johannesburg",
    description: "JNB",
    lat: -26.13,
    lng: 28.24,
    base: 176,
  },
  {
    id: "dxb",
    label: "Dubai",
    description: "DXB",
    lat: 25.25,
    lng: 55.36,
    base: 294,
  },
  {
    id: "bom",
    label: "Mumbai",
    description: "BOM",
    lat: 19.09,
    lng: 72.87,
    base: 527,
    status: "critical",
  },
  {
    id: "sin",
    label: "Singapore",
    description: "SIN",
    lat: 1.36,
    lng: 103.99,
    base: 582,
  },
  {
    id: "hkg",
    label: "Hong Kong",
    description: "HKG",
    lat: 22.31,
    lng: 113.92,
    base: 415,
  },
  {
    id: "hnd",
    label: "Tokyo",
    description: "HND",
    lat: 35.55,
    lng: 139.78,
    base: 738,
  },
  {
    id: "syd",
    label: "Sydney",
    description: "SYD",
    lat: -33.94,
    lng: 151.18,
    base: 269,
  },
];

// Where orders come from. Growers in each city are served by the nearest open depot.
const growers: { id: string; at: [number, number] }[] = [
  { id: "vancouver", at: [49.28, -123.12] },
  { id: "mexico-city", at: [19.43, -99.13] },
  { id: "toronto", at: [43.65, -79.38] },
  { id: "lima", at: [-12.05, -77.04] },
  { id: "buenos-aires", at: [-34.6, -58.38] },
  { id: "lagos", at: [6.52, 3.38] },
  { id: "madrid", at: [40.42, -3.7] },
  { id: "moscow", at: [55.75, 37.62] },
  { id: "nairobi", at: [-1.29, 36.82] },
  { id: "delhi", at: [28.61, 77.21] },
  { id: "jakarta", at: [-6.2, 106.85] },
  { id: "seoul", at: [37.57, 126.98] },
  { id: "perth", at: [-31.95, 115.86] },
];

function distance(
  [lat1, lng1]: [number, number],
  [lat2, lng2]: [number, number],
) {
  const r = Math.PI / 180;
  const a =
    Math.sin(((lat2 - lat1) * r) / 2) ** 2 +
    Math.cos(lat1 * r) *
      Math.cos(lat2 * r) *
      Math.sin(((lng2 - lng1) * r) / 2) ** 2;
  return 2 * Math.asin(Math.sqrt(a));
}


export default function Demo() {
  const [points, setPoints] = useState<Depot[]>(() =>
    depots.map((depot) => ({ ...depot, value: depot.base })),
  );

  useEffect(() => {
    const random = seeded(11);
    const timer = window.setInterval(() => {
      if (document.hidden) return;
      setPoints((current) =>
        current.map((depot) => {
          const value = depot.value ?? depot.base;
          // Wander a little, then drift back towards the depot's usual rate.
          const next =
            value +
            (random() - 0.5) * depot.base * 0.12 +
            (depot.base - value) * 0.25;
          return { ...depot, value: Math.max(depot.base * 0.6, next) };
        }),
      );
    }, 2000);
    return () => window.clearInterval(timer);
  }, []);

  const arcs = useMemo<GeoMapArc[]>(() => {
    const open = depots.filter((depot) => depot.status !== "critical");
    return growers.map((grower) => {
      let best = open[0];
      for (const depot of open)
        if (
          distance(grower.at, [depot.lat, depot.lng]) <
          distance(grower.at, [best.lat, best.lng])
        )
          best = depot;
      return { id: grower.id, from: grower.at, to: best.id };
    });
  }, []);

  return (
    <LookDemo initial="vivid" wide>
      {(look) => <Depots look={look} points={points} arcs={arcs} />}
    </LookDemo>
  );
}

function Depots({ look, points, arcs }: { look: ChartCardLook; points: GeoMapPoint[]; arcs: GeoMapArc[] }) {
  const { accent, main } = useLookColors(look, look === "solid" ? "#0e7490" : "#0ea5e9");
  const slots = useSlotColors(look);
  return (
    <ChartCard
      look={look}
      accent={accent}
      icon={<IconPlant2 />}
      title="Thorne & Hallam Seeds"
      description="Packets shipped per hour by depot. Mumbai is clearing a backlog, so new orders go to the next depot."
      style={
        look === "solid"
          ? ({ "--geo-map-surface": `color-mix(in oklab, ${accent} 50%, #0b1220)` } as CSSProperties)
          : slots
            ? undefined
            : ({ "--geo-map-tag": deepFill("#0ea5e9"), "--geo-map-tag-ink": lightInkOn(deepFill("#0ea5e9")) } as CSSProperties)
      }
      action={
        <span className="inline-flex h-6 items-center gap-1.5 rounded-(--radius-pill) bg-foreground/8 px-2 text-[11px] font-medium text-foreground">
          Live
        </span>
      }
    >
      <GeoMap
        bare
        dotShape={look === "ticks" ? "tick" : "dot"}
        labelTop={4}
        points={points}
        arcs={arcs}
        colors={
          look === "solid"
            ? { marker: "#ffffff", arc: "#ffffff", land: "rgb(255 255 255 / 0.28)", warn: "#fde68a", critical: "#fecaca" }
            : slots
              ? { marker: `color-mix(in oklab, ${main} 72%, var(--color-foreground))`, arc: `color-mix(in oklab, ${main} 72%, var(--color-foreground))`, land: `color-mix(in oklab, color-mix(in oklab, ${main} 45%, var(--color-muted-foreground)) 60%, transparent)` }
              : { marker: "#0ea5e9", arc: "#0ea5e9", land: "color-mix(in oklab, color-mix(in oklab, #0ea5e9 50%, var(--color-muted-foreground)) 72%, transparent)", warn: "#f59e0b", critical: "#f43f5e" }
        }
        valueLabel="packets/h"
        valueFormatter={(value) => Math.round(value).toLocaleString("en-GB")}
      />
    </ChartCard>
  );
}

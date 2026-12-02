/** Adapted from dashboardcn (MIT), copyright 2026 dashboardcn contributors.
 * Source: https://github.com/NoahGdev/dashboardcn/tree/b1ffacbca0f7a0be60135c8665b9e8c267205c48
 * License: licenses/third-party.txt in the neo/ui repository
 */
"use client";

import { IconDroplet } from "@tabler/icons-react";
import { ChartCard, useLookColors, useSlotColors, type ChartCardLook } from "@/components/neo/chart-card";
import { SankeyChart } from "@/components/neo/sankey-chart";
import { LookDemo } from "./_look-demo";

// Megalitres a month: sources on the left flow into uses on the right.
const links = [
  { source: "River", target: "Potatoes", value: 8 },
  { source: "River", target: "Barley", value: 7 },
  { source: "River", target: "Dairy shed", value: 3 },
  { source: "River", target: "Orchard", value: 2 },
  { source: "Borehole", target: "Cattle troughs", value: 7 },
  { source: "Borehole", target: "Orchard", value: 2 },
  { source: "Borehole", target: "Farmhouse", value: 1 },
  { source: "Rain tanks", target: "Dairy shed", value: 5 },
  { source: "Rain tanks", target: "Polytunnels", value: 1 },
  { source: "Mains", target: "Farmhouse", value: 5 },
  { source: "Mains", target: "Dairy shed", value: 2 },
  { source: "Mains", target: "Barley", value: 1 },
  { source: "Reservoir", target: "Polytunnels", value: 4 },
  { source: "Reservoir", target: "Dairy shed", value: 1 },
  { source: "Reservoir", target: "Barley", value: 1 },
];
const total = links.reduce((sum, link) => sum + link.value, 0);
const sources = ["River", "Borehole", "Rain tanks", "Mains", "Reservoir"];
const uses = ["Dairy shed", "Barley", "Potatoes", "Cattle troughs", "Farmhouse", "Polytunnels", "Orchard"];

function FarmWater({ look }: { look: ChartCardLook }) {
  // Solid paints the card from the accent, so it keeps a deep one under its white text.
  const { accent, main, series } = useLookColors(look, look === "solid" ? "#0369a1" : "#0ea5e9");
  // Slot looks and Solid have a series of their own; the rest step down from the accent, so nothing mixes to mauve.
  const slots = useSlotColors(look);
  const colors =
    slots || look === "solid"
      ? series
      : [0, 1, 2, 3, 4].map((i) => `color-mix(in oklab, ${main} ${100 - i * 10}%, var(--color-card))`);
  // Uses take a second soft hue here, and a softened ink where the look has its own series.
  const useColor = slots || look === "solid" ? "color-mix(in oklab, var(--color-foreground) 50%, var(--color-card))" : "#14b8a6";
  return (
    <ChartCard
      look={look}
      accent={accent}
      icon={<IconDroplet />}
      title="Glen Farm"
      value={total}
      format="number"
      suffix="megalitres"
      description="Where this month's water came from and went"
    >
      <div className="mb-2 flex justify-between text-xs font-medium text-muted-foreground">
        <span>Sources</span>
        <span>Uses</span>
      </div>
      <SankeyChart
        linkOpacity={0.55}
        ticks={look === "ticks"}
        nodes={[
          ...sources.map((name, i) => ({ name, color: colors[i] })),
          ...uses.map((name) => ({ name, color: useColor })),
        ]}
        links={links}
        valueFormatter={(value) => `${value} ML`}
        className="h-80"
      />
    </ChartCard>
  );
}

export default function Demo() {
  return <LookDemo initial="vivid">{(look) => <FarmWater look={look} />}</LookDemo>;
}

"use client";

import { useState } from "react";
import { IconDroplet } from "@tabler/icons-react";

import { ChartCard, useLookColors, type ChartCardLook } from "@/components/neo/chart-card";
import { Donut3D, type Donut3DSlice } from "@/components/neo/donut-3d";
import { LookDemo } from "./_look-demo";

const ACCENT = "#1b998b";

// Harrowgate Water's capital programme for 2026–27, in millions of pounds.
const programme: Donut3DSlice[] = [
  { id: "mains", label: "Mains renewal", value: 17.4 },
  { id: "treatment", label: "Treatment works", value: 11.2 },
  { id: "leaks", label: "Leak detection", value: 6.8 },
  { id: "meters", label: "Smart meters", value: 5.1 },
  { id: "reservoirs", label: "Reservoir safety", value: 4.6 },
  { id: "flood", label: "Flood defence", value: 3.5 },
];
const total = programme.reduce((sum, slice) => sum + slice.value, 0);
const millions = (value: number) => `£${value.toFixed(1)}m`;

function WaterProgramme({ look }: { look: ChartCardLook }) {
  const { accent } = useLookColors(look, ACCENT);
  const [front, setFront] = useState("mains");
  const slice = programme.find((entry) => entry.id === front);
  return (
    <ChartCard
      look={look}
      accent={accent}
      icon={<IconDroplet />}
      title="Harrowgate Water"
      value={total * 1_000_000}
      format="currency"
      currency="GBP"
      maximumFractionDigits={1}
      delta={0.118}
      deltaLabel="on 2025–26"
      description="Capital programme by scheme, 2026–27"
      footer={<span>Drag the ring or use the arrow keys. {slice ? `${slice.label} is at the front.` : null}</span>}
    >
      <Donut3D
        look={look}
        accent={ACCENT}
        aria-label="Harrowgate Water capital programme by scheme"
        data={programme}
        value={front}
        onValueChange={(id) => setFront(id)}
        valueFormatter={millions}
        totalLabel="2026–27"
      />
    </ChartCard>
  );
}

export default function Donut3DDemo() {
  return <LookDemo initial="vivid">{(look) => <WaterProgramme look={look} />}</LookDemo>;
}

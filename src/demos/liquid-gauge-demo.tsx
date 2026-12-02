"use client";

import * as React from "react";
import { IconDroplet } from "@tabler/icons-react";
import { ChartCard, useLookColors, type ChartCardLook } from "@/components/neo/chart-card";
import { LiquidGauge } from "@/components/neo/liquid-gauge";
import { LookDemo } from "./_look-demo";

const accent = "#0077b6";
const megalitres = (value: number) => `${value.toLocaleString("en-GB", { maximumFractionDigits: 0 })} Ml`;

// Kestrel Fell Water's three upland reservoirs, in megalitres, against the winter refill curve.
const reservoirs = [
  { id: "upper-tarn", label: "Upper Tarn", capacity: 4820, curve: 3760, now: 3954, before: 3180 },
  { id: "hollin-beck", label: "Hollin Beck", capacity: 2610, curve: 1880, now: 1672, before: 1305 },
  { id: "scarth-moss", label: "Scarth Moss", capacity: 1940, curve: 1360, now: 795, before: 640 },
];

function ReservoirStock({ look }: { look: ChartCardLook }) {
  const colors = useLookColors(look, accent);
  const [period, setPeriod] = React.useState("now");
  const key = period === "now" ? "now" : "before";
  const held = reservoirs.reduce((sum, r) => sum + r[key], 0);
  const capacity = reservoirs.reduce((sum, r) => sum + r.capacity, 0);
  return (
    <ChartCard
      look={look}
      accent={colors.accent}
      icon={<IconDroplet />}
      title="Kestrel Fell Water"
      value={held / capacity}
      format="percent"
      maximumFractionDigits={0}
      animateValue
      description="Reservoir stock. The line in each is the winter refill curve."
      periods={[
        { value: "now", label: "7 Nov" },
        { value: "before", label: "7 Oct" },
      ]}
      period={period}
      onPeriodChange={setPeriod}
      footer={<span>{megalitres(held)} held of {megalitres(capacity)}. Hover or tab to a reservoir for its figures.</span>}
    >
      <div className="grid grid-cols-3 justify-items-center gap-3 py-2">
        {reservoirs.map((r) => (
          <LiquidGauge
            key={r.id}
            look={look}
            accent={accent}
            label={r.label}
            value={r[key]}
            max={r.capacity}
            target={r.curve}
            formatAmount={megalitres}
            size={148}
          />
        ))}
      </div>
    </ChartCard>
  );
}

export default function LiquidGaugeDemo() {
  return <LookDemo initial="vivid">{(look) => <ReservoirStock look={look} />}</LookDemo>;
}

"use client";

import { IconRun } from "@tabler/icons-react";
import { ChartCard, useLookColors, type ChartCardLook } from "@/components/neo/chart-card";
import { NeedleGauge, type NeedleGaugeZone } from "@/components/neo/needle-gauge";
import { LookDemo } from "./_look-demo";

const accent = "#0ea5e9";

// Harbour Road Running Club: a runner's training load against her own four-week baseline,
// as a ratio where 0.8 to 1.3 is the steady range.
const zones: NeedleGaugeZone[] = [
  { to: 0.8, label: "Detraining" },
  { to: 1.3, label: "Optimal" },
  { to: 2, label: "Injury risk" },
];

function TrainingLoad({ look }: { look: ChartCardLook }) {
  const colors = useLookColors(look, accent);
  return (
    <ChartCard
      look={look}
      accent={colors.accent}
      icon={<IconRun />}
      title="Harbour Road Running Club"
      description="Maren Aldous, training load against baseline"
      footer={<span>Based on the last 7 days of sessions against her four-week average.</span>}
    >
      <NeedleGauge
        look={look}
        accent={accent}
        value={0.92}
        min={0}
        max={2}
        zones={zones}
        label="Load ratio"
        formatValue={(v) => `${v.toFixed(2)}×`}
        description="Recent load is in line with her baseline for steady adaptation. Compared with a week ago it is trending down."
        readouts={[
          { label: "Load", value: "23 pts" },
          { label: "Ratio", value: "0.92×" },
          { label: "Week", value: "−8%" },
        ]}
      />
    </ChartCard>
  );
}

export default function NeedleGaugeDemo() {
  return <LookDemo initial="vivid">{(look) => <TrainingLoad look={look} />}</LookDemo>;
}

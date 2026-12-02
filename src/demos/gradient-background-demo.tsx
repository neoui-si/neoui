"use client";

import * as React from "react";

import { ChartCard } from "@/components/neo/chart-card";
import { GradientBackground, GradientPicker } from "@/components/neo/gradient-background";
import { LookDemo } from "./_look-demo";

const accent = "#0369a1";

export default function GradientBackgroundDemo() {
  const [preset, setPreset] = React.useState("clear-day");
  return (
    <LookDemo wide initial="vivid">
      {(look) => (
        <ChartCard look={look} accent={accent} title="Brackenmoor Observatory" description="Pick a palette for the visitor page, then copy it as CSS.">
          <GradientBackground preset={preset} className="min-h-72">
            <h3 className="text-lg font-semibold tracking-tight">Open evenings, Fridays from 9 January</h3>
            <p className="mt-1 text-sm text-muted-foreground">Two telescopes, one talk and hot soup. £7 each, and under-12s come free.</p>
          </GradientBackground>
          <GradientPicker look={look} accent={accent} value={preset} onValueChange={setPreset} />
        </ChartCard>
      )}
    </LookDemo>
  );
}

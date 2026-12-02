"use client";

import { IconPick } from "@tabler/icons-react";
import { ChartCard, useLookColors, type ChartCardLook } from "@/components/neo/chart-card";
import { CandlestickChart, type Candle } from "@/components/neo/candlestick-chart";
import { LookDemo } from "./_look-demo";

const accent = "#ef3054";

// Tarnmoor Lithium, 40 trading sessions to 6 November. A drill result on 14 October lifts it.
const sessions: Candle[] = (() => {
  const out: Candle[] = [];
  let price = 4.18;
  let day = Date.UTC(2026, 8, 10);
  let seed = 17;
  const random = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  while (out.length < 40) {
    const weekday = new Date(day).getUTCDay();
    if (weekday !== 0 && weekday !== 6) {
      const i = out.length;
      const news = i === 24;
      const drift = news ? 0.46 : i > 24 ? -0.012 : 0.006;
      const open = price + (random() - 0.5) * 0.06;
      const close = Math.max(2, open + drift + (random() - 0.5) * 0.22);
      const high = Math.max(open, close) + random() * 0.12;
      const low = Math.min(open, close) - random() * 0.12;
      const round = (v: number) => Math.round(v * 100) / 100;
      out.push({
        label: new Date(day).toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "UTC" }),
        open: round(open),
        high: round(high),
        low: round(low),
        close: round(close),
        volume: Math.round((news ? 9.4 : 1.6 + random() * 1.8 + (i > 24 ? 1.2 : 0)) * 1_000_000),
      });
      price = close;
    }
    day += 86_400_000;
  }
  return out;
})();

const first = sessions[0]!;
const last = sessions[sessions.length - 1]!;
const dollars = (value: number) => `$${value.toFixed(2)}`;

function LithiumSessions({ look }: { look: ChartCardLook }) {
  const colors = useLookColors(look, accent);
  return (
    <ChartCard
      look={look}
      accent={colors.accent}
      icon={<IconPick />}
      title="Tarnmoor Lithium"
      description="TML, daily sessions with shares traded. Filled candles closed up, hollow ones closed down."
      value={last.close}
      format="currency"
      currency="USD"
      delta={(last.close - first.open) / first.open}
      deltaLabel={`since ${first.label}`}
    >
      <CandlestickChart
        look={look}
        accent={accent}
        aria-label="Tarnmoor Lithium daily sessions"
        data={sessions}
        height={230}
        formatPrice={dollars}
      />
    </ChartCard>
  );
}

export default function CandlestickChartDemo() {
  return <LookDemo initial="vivid">{(look) => <LithiumSessions look={look} />}</LookDemo>;
}

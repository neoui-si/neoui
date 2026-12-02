"use client";

import * as React from "react";
import { IconBooks } from "@tabler/icons-react";
import { ChartCard, useLookColors, type ChartCardLook } from "@/components/neo/chart-card";
import { CalendarHeatmap, type CalendarHeatmapDatum } from "@/components/neo/calendar-heatmap";
import { LookDemo } from "./_look-demo";

const accent = "#40916c";

// Copperleaf Library's loans per day for the 26 weeks to Friday 6 November 2026. Closed on
// Sundays, late opening on Thursdays, quiet in the August holiday week and busy at half term.
function loans(): CalendarHeatmapDatum[] {
  let seed = 41;
  const next = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
  const rows: CalendarHeatmapDatum[] = [];
  const end = new Date(2026, 10, 6);
  for (let i = 0; i < 26 * 7; i += 1) {
    const date = new Date(end.getFullYear(), end.getMonth(), end.getDate() - i);
    const day = date.getDay();
    if (day === 0) continue;
    const base = day === 6 ? 96 : day === 4 ? 118 : 72;
    const closedWeek = date.getMonth() === 7 && date.getDate() >= 10 && date.getDate() <= 15;
    const halfTerm = date.getMonth() === 9 && date.getDate() >= 26;
    const value = closedWeek ? 0 : Math.round(base * (halfTerm ? 1.45 : 1) * (0.55 + next() * 0.7));
    const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
    rows.push({ date: key, value });
  }
  return rows;
}

const data = loans();
const total = data.reduce((sum, row) => sum + row.value, 0);
const long = new Intl.DateTimeFormat("en-GB", { weekday: "long", day: "numeric", month: "long" });

function LibraryLoans({ look }: { look: ChartCardLook }) {
  const colors = useLookColors(look, accent);
  const [day, setDay] = React.useState<string | null>(null);
  const picked = day ? data.find((row) => row.date === day) : undefined;
  return (
    <ChartCard
      look={look}
      accent={colors.accent}
      icon={<IconBooks />}
      title="Copperleaf Library"
      value={total}
      suffix="loans"
      description="Books, audiobooks and games lent each day, May to November"
      footer={
        <span aria-live="polite">
          {picked
            ? `${long.format(new Date(`${picked.date}T12:00:00`))}: ${picked.value} loans at the desk and self-service`
            : "Select a day to pin it. Closed on Sundays and for the August refit."}
        </span>
      }
    >
      <CalendarHeatmap
        look={look}
        accent={accent}
        data={data}
        weeks={26}
        endDate="2026-11-06"
        unit="loans"
        value={day}
        onValueChange={(date) => setDay(date)}
        aria-label="Copperleaf Library loans per day, 26 weeks to 6 November 2026"
      />
    </ChartCard>
  );
}

export default function CalendarHeatmapDemo() {
  return <LookDemo initial="vivid">{(look) => <LibraryLoans look={look} />}</LookDemo>;
}

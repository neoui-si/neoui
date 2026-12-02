import { useState } from "react";
import { IconBuildingStore } from "@tabler/icons-react";
import { ChartCard, useLookColors, type ChartCardLook } from "@/components/neo/chart-card";
import { GeoChoropleth, type GeoChoroplethCounty } from "@/components/neo/geo-choropleth";
import { US_CENSUS_REGIONS, US_STATES, US_VIEWBOX } from "@/components/neo/us-states";
import { LookDemo } from "./_look-demo";

const regions = US_CENSUS_REGIONS.map(({ id, name }) => ({ id, name }));
const regionOf = (code: string) => US_CENSUS_REGIONS.find((r) => r.codes.includes(code))!.id;

// Average sales per store, in thousands of dollars: busier on the coasts and in the big metros.
const SALES: Record<string, number> = {
  AL: 182, AK: 214, AZ: 268, AR: 151, CA: 452, CO: 296, CT: 318, DE: 241, DC: 398, FL: 334,
  GA: 276, HI: 287, ID: 174, IL: 341, IN: 198, IA: 163, KS: 158, KY: 171, LA: 189, ME: 166,
  MD: 305, MA: 389, MI: 236, MN: 259, MS: 132, MO: 204, MT: 149, NE: 167, NV: 281, NH: 247,
  NJ: 356, NM: 168, NY: 471, NC: 252, ND: 141, OH: 227, OK: 161, OR: 274, PA: 288, RI: 262,
  SC: 213, SD: 138, TN: 231, TX: 364, UT: 243, VT: 156, VA: 293, WA: 349, WV: 127, WI: 211, WY: 136,
};
const FLAGSHIP = new Set(["CA", "NY", "IL", "TX"]);

const counties: GeoChoroplethCounty[] = US_STATES.map((s) => ({
  id: s.code,
  name: s.name,
  region: regionOf(s.code),
  path: s.path,
  center: s.center,
  value: SALES[s.code]!,
  flagship: FLAGSHIP.has(s.code),
}));

export default function Demo() {
  return <LookDemo initial="vivid" wide>{(look) => <Stores look={look} />}</LookDemo>;
}

function Stores({ look }: { look: ChartCardLook }) {
  const { accent, main } = useLookColors(look, "#0ea5e9");
  const [selected, setSelected] = useState<string | null>("CO");
  return (
    <ChartCard
      look={look}
      accent={accent}
      icon={<IconBuildingStore />}
      title="Harlow & Pike store sales"
      description="Average sales per store in every US state. Switch the legend to see the four Census regions."
    >
      <GeoChoropleth
        counties={counties}
        regions={regions}
        viewBox={[US_VIEWBOX.width, US_VIEWBOX.height]}
        unit={{ one: "state", many: "states" }}
        valueLabel="Avg. sales per store"
        formatValue={(v) => `$${v}K`}
        color={main}
        defaultLevel="county"
        selectedId={selected}
        onSelectedChange={setSelected}
      />
    </ChartCard>
  );
}

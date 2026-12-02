import { IconBuildingWarehouse } from "@tabler/icons-react";
import { ChartCard, type ChartCardLook } from "@/components/neo/chart-card";
import { IsometricBarChart, type IsometricBarChartDatum } from "@/components/neo/isometric-bar-chart";
import { LookDemo } from "./_look-demo";

const accent = "#0f766e";
const whole = new Intl.NumberFormat("en-GB");

// Pallets stored in each bay at Dunmore Freight Park, Shed 2, at the end of Tuesday's shift.
const bays: IsometricBarChartDatum[] = [
  { id: "a1", label: "Bay A1", value: 1240 },
  { id: "a2", label: "Bay A2", value: 860 },
  { id: "a3", label: "Bay A3", value: 1510 },
  { id: "b1", label: "Bay B1", value: 640 },
  { id: "b2", label: "Bay B2", value: 1120 },
  { id: "b3", label: "Bay B3", value: 980 },
];

const stored = bays.reduce((sum, bay) => sum + bay.value, 0);

function Shed({ look }: { look: ChartCardLook }) {
  return (
    <ChartCard
      look={look}
      accent={accent}
      icon={<IconBuildingWarehouse />}
      title="Dunmore Freight Park, Shed 2"
      value={stored}
      suffix="pallets"
      delta={-0.038}
      deltaLabel="since Monday"
      description="Pallets per bay, laid out as the bays stand. Turn the floor or drag it sideways."
    >
      <IsometricBarChart
        look={look}
        accent={accent}
        aria-label="Dunmore Freight Park Shed 2 pallets per bay"
        data={bays}
        columns={3}
        max={1600}
        valueFormatter={(value) => whole.format(value)}
      />
    </ChartCard>
  );
}

export default function IsometricBarChartDemo() {
  return <LookDemo initial="vivid">{(look) => <Shed look={look} />}</LookDemo>;
}

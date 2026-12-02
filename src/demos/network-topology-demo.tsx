"use client";

import { IconDesk, IconDeviceDesktop, IconMicroscope, IconPrinter, IconRadioactive, IconRouter, IconServer, IconStethoscope } from "@tabler/icons-react";
import * as React from "react";

import { NetworkTopology, type NetworkShape } from "@/components/neo/network-topology";
import { PeriodTabs } from "@/components/neo/period-tabs";
import { DiagramDemo } from "./_diagram-demo";

const devices = [
  { id: "desk", label: "Front desk", icon: <IconDesk /> },
  { id: "lab", label: "Lab", icon: <IconMicroscope /> },
  { id: "records", label: "Records", icon: <IconServer /> },
  { id: "xray", label: "X-ray", icon: <IconRadioactive /> },
  { id: "room", label: "Clinic room", icon: <IconStethoscope /> },
  { id: "print", label: "Printer", icon: <IconPrinter /> },
  { id: "office", label: "Office", icon: <IconDeviceDesktop /> },
];

export default function NetworkTopologyDemo() {
  const [topology, setTopology] = React.useState<NetworkShape>("star");
  return (
    <div className="grid w-full max-w-4xl gap-3 [&>*]:min-w-0">
      <div data-slot="demo-controls" className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1.5 text-xs text-muted-foreground">
        <span>Layout</span>
        <PeriodTabs
          aria-label="Layout"
          options={[
            { value: "star", label: "Star" },
            { value: "mesh", label: "Mesh" },
            { value: "ring", label: "Ring" },
          ]}
          value={topology}
          onValueChange={(value) => setTopology(value as NetworkShape)}
        />
      </div>
      <DiagramDemo start={5} min={3} max={devices.length} noun="device" turns={false}>
        {({ look, corners, count }) => (
          <NetworkTopology
            key={topology}
            look={look}
            corners={corners}
            topology={topology}
            title="Fellside Clinic network"
            description="One link goes down, and the layout decides what happens next."
            accent="#0ea5e9"
            label={`Devices at Fellside Clinic wired as a ${topology}. A packet crosses, one link goes down, and it tries again.`}
            devices={devices.slice(0, count)}
            hub="Clinic switch"
            hubIcon={<IconRouter />}
          />
        )}
      </DiagramDemo>
    </div>
  );
}

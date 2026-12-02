"use client";

import { MindMap } from "@/components/neo/mind-map";
import { DiagramDemo } from "./_diagram-demo";

const branches = [
  { id: "food", label: "Food", leaves: ["Cake stall", "Hog roast", "Tea urn"] },
  { id: "games", label: "Games", leaves: ["Coconut shy", "Tug of war"] },
  { id: "money", label: "Money", leaves: ["Raffle", "Float", "Grant form"] },
  { id: "people", label: "Helpers", leaves: ["Rota", "First aid"] },
  { id: "field", label: "The field", leaves: ["Marquee", "Parking", "Bins"] },
  { id: "word", label: "Publicity", leaves: ["Posters", "Parish news"] },
];

export default function MindMapDemo() {
  return (
    <DiagramDemo start={5} min={2} max={branches.length} noun="branch" turns={false}>
      {({ look, corners, count }) => (
        <MindMap
          look={look}
          corners={corners}
          title="Village fête plan"
          description="Everything that hangs off one idea, on one page."
          accent="#15803d"
          label="A mind map for the Ashby village fête, with branches for food, games, money, helpers and the field."
          idea="Ashby fête"
          branches={branches.slice(0, count)}
        />
      )}
    </DiagramDemo>
  );
}

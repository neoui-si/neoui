"use client";

import { HeroTabs } from "@/components/neo/hero-tabs";

export default function HeroTabsDemo() {
  return (
    <HeroTabs
      name="Wardround"
      title="Every shift covered by Friday."
      description="Rotas for small care homes, with swaps your staff can settle themselves."
      action={{ label: "Build your rota", href: "#rota" }}
      week={{
        label: "This week",
        note: "3 gaps left, all at weekends",
        today: 3,
        days: [
          { short: "M", name: "Monday" },
          { short: "T", name: "Tuesday" },
          { short: "W", name: "Wednesday" },
          { short: "T", name: "Thursday" },
          { short: "F", name: "Friday" },
          { short: "S", name: "Saturday" },
          { short: "S", name: "Sunday" },
        ],
      }}
      image="/assets/neo/hero/fluid.webp"
      filled={{ value: 98, label: "shifts filled" }}
      swaps={3}
      swapsLabel={{ one: "swap to agree", other: "swaps to agree" }}
      tonight={{
        label: "On tonight",
        count: 6,
        unit: "staff",
        people: [
          { initials: "JM", color: "#b4561c" },
          { initials: "LN", color: "#0f766e" },
          { initials: "DO", color: "#1d4ed8" },
        ],
      }}
      request={{
        message: "Priya can cover Saturday night. Accept the swap?",
        acceptLabel: "Accept",
        confirmation: "Swap agreed. Priya covers Saturday night.",
        undoLabel: "Undo",
      }}
    />
  );
}

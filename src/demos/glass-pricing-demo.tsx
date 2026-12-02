"use client";

import { IconBuildingCommunity, IconBuildingEstate, IconHome } from "@tabler/icons-react";

import { GlassPricing, type GlassPricingPlan } from "@/components/neo/glass-pricing";

const plans: GlassPricingPlan[] = [
  {
    name: "Village hall",
    blurb: "One hall, one diary, and the people who keep it.",
    monthly: 0,
    yearly: 0,
    cta: "Start free",
    icon: <IconHome stroke={1.8} />,
    features: [{ label: "1 hall" }, { label: "3 bookers" }, { label: "Public diary page" }, { label: "Card and BACS payments", included: false }, { label: "Key safe codes", included: false }],
  },
  {
    name: "Parish",
    blurb: "Several rooms, card payments and a key safe log.",
    monthly: 24,
    yearly: 19,
    cta: "Try Parish",
    recommended: true,
    icon: <IconBuildingCommunity stroke={1.8} />,
    features: [{ label: "Up to 6 rooms" }, { label: "Card and BACS payments" }, { label: "Key safe codes" }, { label: "Hirer reminders" }, { label: "Single sign-on", included: false }],
  },
  {
    name: "District",
    blurb: "A council's halls under one roof, with its reports.",
    monthly: 68,
    yearly: 54,
    cta: "Talk to us",
    icon: <IconBuildingEstate stroke={1.8} />,
    features: [{ label: "Unlimited rooms" }, { label: "Council reporting" }, { label: "Single sign-on" }, { label: "Named support person" }, { label: "Everything in Parish" }],
  },
];

export default function GlassPricingDemo() {
  return (
    <GlassPricing
      title="One diary for the whole hall."
      subtitle="Free for one room. Pay when the parish joins."
      plans={plans}
      proof={{
        label: "212 parishes on this plan",
        people: [
          { initials: "RP", color: "#b9502a" },
          { initials: "DO", color: "#5f5583" },
          { initials: "AK", color: "#2f6e60" },
          { initials: "MW", color: "#8f6216" },
        ],
      }}
    />
  );
}

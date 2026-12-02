import { lazy } from "react";

export const groups = [
  {
    label: "Charts",
    parts: [
      { name: "sankey-chart", title: "Sankey chart", section: "components", Demo: lazy(() => import("./demos/sankey-chart-demo")) },
      { name: "candlestick-chart", title: "Candlestick chart", section: "components", Demo: lazy(() => import("./demos/candlestick-chart-demo")) },
      { name: "calendar-heatmap", title: "Calendar heatmap", section: "components", Demo: lazy(() => import("./demos/calendar-heatmap-demo")) },
      { name: "needle-gauge", title: "Needle gauge", section: "components", Demo: lazy(() => import("./demos/needle-gauge-demo")) },
      { name: "isometric-bar-chart", title: "Isometric bar chart", section: "components", Demo: lazy(() => import("./demos/isometric-bar-chart-demo")) },
      { name: "donut-3d", title: "3D donut", section: "components", Demo: lazy(() => import("./demos/donut-3d-demo")) },
      { name: "liquid-gauge", title: "Liquid gauge", section: "components", Demo: lazy(() => import("./demos/liquid-gauge-demo")) },
    ],
  },
  {
    label: "Maps and diagrams",
    parts: [
      { name: "geo-map", title: "Geo map", section: "components", Demo: lazy(() => import("./demos/geo-map-demo")) },
      { name: "geo-choropleth", title: "Choropleth map", section: "components", Demo: lazy(() => import("./demos/geo-choropleth-demo")) },
      { name: "network-topology", title: "Network topology", section: "components", Demo: lazy(() => import("./demos/network-topology-demo")) },
      { name: "mind-map", title: "Mind map", section: "components", Demo: lazy(() => import("./demos/mind-map-demo")) },
    ],
  },
  {
    label: "App parts",
    parts: [
      { name: "event-calendar", title: "Event calendar", section: "components", Demo: lazy(() => import("./demos/event-calendar-demo")) },
      { name: "kanban-project-board", title: "Kanban board", section: "blocks", Demo: lazy(() => import("./demos/kanban-project-board-demo")) },
      { name: "gradient-background", title: "Gradient background", section: "components", Demo: lazy(() => import("./demos/gradient-background-demo")) },
    ],
  },
  {
    label: "Full blocks",
    parts: [
      { name: "work-dashboard", title: "Work dashboard", section: "blocks", Demo: lazy(() => import("./demos/work-dashboard-demo")) },
      { name: "payments-app", title: "Payments app", section: "blocks", Demo: lazy(() => import("./demos/payments-app-demo")) },
      { name: "bento-finance", title: "Finance bento", section: "blocks", Demo: lazy(() => import("./demos/bento-finance-demo")) },
      { name: "hero-tabs", title: "Bento hero", section: "blocks", Demo: lazy(() => import("./demos/hero-tabs-demo")) },
      { name: "glass-pricing", title: "Glass pricing", section: "blocks", Demo: lazy(() => import("./demos/glass-pricing-demo")) },
    ],
  },
];

"use client";

import { WorkDashboard, type WorkDashboardItem } from "@/components/neo/work-dashboard";

// Pellory Wayfinding: station signs and platform kiosks, cycle 22, seen on Tuesday 24 November 2026.
const items: WorkDashboardItem[] = [
  {
    id: "PW-418", title: "Show live departures on the platform kiosk", project: "Kiosk", state: "doing", points: 3, due: "2026-11-24", priority: "high", loggedMinutes: 85,
    steps: [
      { label: "Read the departures feed every 20 seconds", done: true },
      { label: "Lay out six rows for the portrait screen", done: true },
      { label: "Show a plain message when the feed drops" },
      { label: "Check contrast in direct sunlight" },
    ],
  },
  { id: "PW-421", title: "Enlarge platform numbers on overhead signs", project: "Signs", state: "doing", points: 2, due: "2026-11-25" },
  { id: "PW-409", title: "Keep the step-free route switched on between screens", project: "Kiosk", state: "review", points: 2, due: "2026-11-23", priority: "high" },
  { id: "PW-415", title: "Add Welsh station names to the route finder", project: "Route finder", state: "review", points: 1, due: "2026-11-26" },
  { id: "PW-397", title: "Dim kiosk screens overnight", project: "Kiosk", state: "blocked", points: 3, due: "2026-11-25", blocker: { reason: "Needs the new light sensor driver", owner: "Torvald Ames", since: "2026-11-19" } },
  { id: "PW-411", title: "Print layout for the east footbridge map", project: "Signs", state: "blocked", points: 1, due: "2026-11-27", blocker: { reason: "Survey drawings have not arrived", owner: "Rasheeda Kwan", since: "2026-11-20" } },
  { id: "PW-424", title: "Read out the next departure on request", project: "Kiosk", state: "todo", points: 2, due: "2026-11-26" },
  { id: "PW-426", title: "Tidy exit arrows on the concourse set", project: "Signs", state: "todo", points: 1, due: "2026-11-27", priority: "low" },
  { id: "PW-381", title: "Cache the station map for offline use", project: "Route finder", state: "done", points: 5, due: "2026-11-17" },
  { id: "PW-386", title: "New icon set for lifts and ramps", project: "Signs", state: "done", points: 5, due: "2026-11-18" },
  { id: "PW-392", title: "Restart a frozen kiosk on its own", project: "Kiosk", state: "done", points: 3, due: "2026-11-19" },
  { id: "PW-395", title: "Search stations by nearby landmark", project: "Route finder", state: "done", points: 5, due: "2026-11-20" },
  { id: "PW-402", title: "Larger touch targets on the ticket help screen", project: "Kiosk", state: "done", points: 4, due: "2026-11-23" },
];

export default function WorkDashboardDemo() {
  return (
    <WorkDashboard
      organisation="Pellory Wayfinding"
      person="Henrike Sobel"
      today="2026-11-24"
      items={items}
      focusId="PW-418"
      schedule={[
        { id: "s1", time: "11:15", title: "Kiosk team check-in", detail: "15 minutes, room 2", kind: "meeting" },
        { id: "s2", time: "13:00", title: "Review route finder changes", detail: "With Nadira Pell", kind: "review" },
        { id: "s3", time: "16:00", title: "Sign proofs walk-through", detail: "45 minutes, print bay", kind: "meeting" },
      ]}
      reviews={[
        { id: "r1", title: "Retry a failed departures request", author: "Nadira Pell", waiting: "2 days", size: "4 files" },
        { id: "r2", title: "High contrast theme for night signs", author: "Brannoc Lisle", waiting: "1 day", size: "11 files" },
        { id: "r3", title: "Shorter names on narrow blades", author: "Ilinca Marr", waiting: "3 hours", size: "2 files" },
      ]}
      cycle={{
        name: "Cycle 22",
        days: ["2026-11-16", "2026-11-17", "2026-11-18", "2026-11-19", "2026-11-20", "2026-11-23", "2026-11-24", "2026-11-25", "2026-11-26", "2026-11-27"],
        scope: [34, 34, 34, 37, 37, 37, 37],
        done: [0, 5, 10, 13, 18, 22, 22],
      }}
      week={[
        { label: "Mon", logged: 6.5, planned: 0 },
        { label: "Tue", logged: 2.5, planned: 4 },
        { label: "Wed", logged: 0, planned: 7 },
        { label: "Thu", logged: 0, planned: 7 },
        { label: "Fri", logged: 0, planned: 5.5 },
      ]}
      upcoming={[
        { id: "u1", date: "2026-11-25", title: "Kiosk rehearsal at Platform 3", detail: "07:00, before the first train" },
        { id: "u2", date: "2026-11-26", title: "Firmware freeze", detail: "Changes close at 17:00" },
        { id: "u3", date: "2026-11-27", title: "Cycle 22 closes", detail: "Demo to station staff" },
        { id: "u4", date: "2026-11-30", title: "Cycle 23 planning", detail: "Bring blocked items" },
      ]}
      focusSlot={{ start: "14:00", end: "15:30", length: "90 minutes" }}
    />
  );
}

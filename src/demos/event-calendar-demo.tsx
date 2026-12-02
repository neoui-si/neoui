import { useState } from "react";
import { IconStethoscope } from "@tabler/icons-react";
import {
  ChartCard,
  useLookColors,
  useSlotColors,
  type ChartCardLook,
} from "@/components/neo/chart-card";
import {
  EventCalendar,
  type EventCalendarEvent,
} from "@/components/neo/event-calendar";
import { LookDemo } from "./_look-demo";

const accent = "#334155";
// The hues beside the accent are named here: a mix of the accent with blue comes out mauve.
const hues = ["#1d4ed8", "#0f766e", "#0369a1", "#4d7c0f"];

/**
 * The events' colours on each look: the look's own series where it has one, else the accent and
 * the named hues, lifted the way the accent is on Night and on Vivid in dark.
 */
function useEventColors(look: ChartCardLook) {
  const { accent: fill, main, series } = useLookColors(look, accent);
  const slots = useSlotColors(look);
  // Solid's series is see-through white, too weak under text on a filled block, so these are opaque.
  if (look === "solid")
    return [100, 90, 80, 70, 62].map(
      (white) => `color-mix(in oklab, white ${white}%, color-mix(in oklab, ${fill} 50%, #0b1220))`,
    );
  if (slots) return series;
  const lift = (hue: string) =>
    look === "night"
      ? `color-mix(in oklab, ${hue} 60%, white)`
      : look === "vivid"
        ? `color-mix(in oklab, ${hue}, white var(--look-lift, 0%))`
        : hue;
  return [main, ...hues.map(lift)];
}

// Three Oaks Vets, a small mixed practice, on Tuesday 20 October 2026 at 10:42.
const NOW = new Date(2026, 9, 20, 10, 42);
const at = (day: number, hour: number, minute = 0) =>
  new Date(2026, 9, day, hour, minute);

const team = {
  rhian: { name: "Rhian Pugh" },
  dele: { name: "Dele Okonkwo" },
  hanne: { name: "Hanne Vik" },
  mateus: { name: "Mateus Pinto" },
  zofia: { name: "Zofia Nowak" },
};

const standups: EventCalendarEvent[] = [19, 21, 23].map((day) => ({
  id: `standup-${day}`,
  title: "Morning handover",
  start: at(day, 9),
  end: at(day, 9, 15),
  color: "chart-2",
  location: "Prep room",
}));

const initialEvents: EventCalendarEvent[] = [
  {
    id: "vaccination-week",
    title: "Puppy vaccination week",
    start: at(19, 0),
    end: at(22, 0),
    allDay: true,
    color: "chart-1",
  },
  {
    id: "stock-take",
    title: "Pharmacy stock take",
    start: at(23, 0),
    end: at(24, 0),
    allDay: true,
    color: "chart-3",
  },
  ...standups,
  {
    id: "dental-list",
    title: "Dental list: three cats",
    start: at(19, 10),
    end: at(19, 11, 30),
    color: "chart-1",
    location: "Theatre",
    attendees: [team.rhian, team.dele, team.hanne],
  },
  {
    id: "lunch-learn",
    title: "Lunch and learn: arthritis care",
    start: at(19, 12, 30),
    end: at(19, 13, 30),
    color: "chart-4",
    location: "Staff room",
  },
  {
    id: "weight-clinic",
    title: "Weight clinic",
    start: at(19, 14, 30),
    end: at(19, 16, 30),
    color: "chart-3",
    location: "Consult 2",
  },
  {
    id: "hollins-call",
    title: "Farm call: Hollins Farm",
    start: at(19, 15),
    end: at(19, 16),
    color: "chart-5",
    location: "Phone",
  },
  {
    id: "spay-list",
    title: "Spay list: Bracken and Moss",
    start: at(20, 9, 30),
    end: at(20, 11),
    color: "chart-1",
    location: "Theatre",
    attendees: [team.mateus, team.zofia, team.rhian, team.dele],
  },
  {
    id: "rota",
    title: "Weekend rota check",
    start: at(20, 14),
    end: at(20, 14, 45),
    color: "chart-5",
    location: "Phone",
  },
  {
    id: "senior-clinic",
    title: "Senior pet clinic",
    start: at(20, 13, 30),
    end: at(20, 15, 30),
    color: "chart-3",
    location: "Consult 2",
  },
  {
    id: "scan-review",
    title: "Ultrasound review",
    start: at(20, 16),
    end: at(20, 17),
    color: "chart-2",
  },
  {
    id: "orthopaedic",
    title: "Cruciate repair",
    start: at(21, 10, 30),
    end: at(21, 12),
    color: "chart-1",
    location: "Theatre",
  },
  {
    id: "farm-round",
    title: "Farm round: TB testing",
    start: at(21, 13),
    end: at(21, 16, 30),
    color: "chart-4",
    location: "Tern Valley Dairy",
  },
  {
    id: "one-on-one",
    title: "1:1 with Hanne",
    start: at(21, 14),
    end: at(21, 14, 30),
    color: "chart-5",
  },
  {
    id: "first-aid",
    title: "Pet first aid course",
    start: at(22, 10),
    end: at(22, 12),
    color: "chart-3",
    location: "Waiting room",
  },
  {
    id: "supplier",
    title: "Supplier call: vaccines",
    start: at(22, 16),
    end: at(22, 16, 45),
    color: "chart-5",
    location: "Phone",
  },
  {
    id: "lump-removal",
    title: "Lump removal: Pickle",
    start: at(22, 14),
    end: at(22, 15, 30),
    color: "chart-1",
    location: "Theatre",
  },
  {
    id: "case-review",
    title: "Case review",
    start: at(23, 10),
    end: at(23, 11),
    color: "chart-4",
  },
  {
    id: "open-evening",
    title: "New owner evening",
    start: at(23, 15, 30),
    end: at(23, 17),
    color: "chart-2",
    location: "Waiting room",
  },
];

function PracticeWeek({ look }: { look: ChartCardLook }) {
  const { accent: fill, main } = useLookColors(look, accent);
  const colors = useEventColors(look);
  const [events, setEvents] = useState(initialEvents);
  const [selected, setSelected] = useState<string | null>(null);
  return (
    <ChartCard look={look} accent={fill} icon={<IconStethoscope />} title="Three Oaks Vets" description="Theatre lists and clinics, week of 19 October">
      <EventCalendar
        className="-mx-5 border-0 @lg/chart-card:-mx-3"
        events={events.map((event) => ({
          ...event,
          color: event.color === "primary" ? main : colors[Number(event.color?.slice(-1) ?? 1) - 1],
        }))}
        accent={main}
        surface={look === "solid" ? `color-mix(in oklab, ${fill} 50%, #0b1220)` : undefined}
        now={NOW}
        defaultDate={NOW}
        locale="en-GB"
        weekStartsOn={1}
        hideWeekends
        selectedEventId={selected}
        onEventClick={(event) => setSelected(event.id)}
        onSlotClick={(start, end, { allDay }) => {
          const id = `new-${start.getTime()}`;
          setEvents((list) => [
            ...list,
            { id, title: "New appointment", start, end, allDay, color: "primary" },
          ]);
          setSelected(id);
        }}
      />
    </ChartCard>
  );
}

export default function Demo() {
  return <LookDemo initial="vivid" wide>{(look) => <PracticeWeek look={look} />}</LookDemo>;
}

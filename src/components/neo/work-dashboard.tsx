"use client";

import * as React from "react";
import {
  IconAlertTriangle,
  IconArrowBackUp,
  IconBellRinging,
  IconCalendarEvent,
  IconCheck,
  IconCircleCheck,
  IconCircleDashed,
  IconClock,
  IconEye,
  IconPlayerPauseFilled,
  IconPlayerPlayFilled,
  IconProgress,
  IconTargetArrow,
  IconUsers,
} from "@tabler/icons-react";

import { cn } from "@/lib/utils";
import { MenuSelect } from "./menu-select";

/**
 * neo/ui: one person's working day on a dark desk. The item to focus on now, with its steps and a
 * timer, sits beside the rest of today; under them are a stat strip, a burn-up with its forecast, the
 * items by state, the assigned table, reviews waiting, blocked items, time logged, dates coming up and
 * an offer to hold a focus block. Counts, points and the forecast are all worked out from the same
 * items, so they cannot disagree. Colours are cool; warm appears only for something that is wrong.
 * Hatching marks planned time and forecast points. It brings its own colours and takes no card look.
 */
export type WorkDashboardState = "todo" | "doing" | "review" | "blocked" | "done";

export interface WorkDashboardItem {
  id: string;
  title: string;
  project: string;
  state: WorkDashboardState;
  points: number;
  /** ISO date, such as 2026-11-24. */
  due: string;
  priority?: "high" | "normal" | "low";
  /** Shown on the focus card as a checklist. */
  steps?: { label: string; done?: boolean }[];
  /** Time already spent on the item. */
  loggedMinutes?: number;
  /** Why a blocked item is stuck, who it waits on and since which ISO date. */
  blocker?: { reason: string; owner: string; since: string };
}
export interface WorkDashboardEntry {
  id: string;
  /** 24-hour start time, such as 09:30. */
  time: string;
  title: string;
  detail: string;
  kind: "meeting" | "review" | "focus";
}
export interface WorkDashboardReview {
  id: string;
  title: string;
  author: string;
  /** How long it has waited, such as "2 days". */
  waiting: string;
  /** Its size, such as "6 files". */
  size: string;
}
export interface WorkDashboardCycle {
  name: string;
  /** Every working day of the cycle, as ISO dates. */
  days: string[];
  /** Points in the cycle on each day so far. */
  scope: number[];
  /** Points finished by the end of each day so far. The last one is today. */
  done: number[];
}
export interface WorkDashboardDay {
  label: string;
  logged: number;
  planned: number;
}
export interface WorkDashboardDate {
  id: string;
  /** ISO date. */
  date: string;
  title: string;
  detail: string;
}
export interface WorkDashboardProps extends Omit<React.ComponentProps<"section">, "children" | "title"> {
  title?: string;
  /** The team or organisation, under the heading. */
  organisation: string;
  /** The person whose work this is. */
  person: string;
  /** Today as an ISO date. */
  today: string;
  items: WorkDashboardItem[];
  /** The item to focus on first. Defaults to the first one in progress. */
  focusId?: string;
  schedule: WorkDashboardEntry[];
  reviews: WorkDashboardReview[];
  cycle: WorkDashboardCycle;
  /** This week's hours, one entry a day. */
  week: WorkDashboardDay[];
  upcoming: WorkDashboardDate[];
  /** A free stretch of today to offer as a focus block. */
  focusSlot?: { start: string; end: string; length: string };
  onFocusDone?: (id: string) => void;
  onReview?: (id: string) => void;
  onNudge?: (id: string) => void;
  onBookFocus?: (slot: { start: string; end: string; itemId?: string }) => void;
}

const DISPLAY = { fontFamily: '"Mona Sans Variable", var(--neo-font-sans, inherit)' } as const;
const RING = "outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-solid focus-visible:outline-[#bae6fd]";
const PRIMARY = cn("inline-flex min-h-10 cursor-pointer items-center justify-center gap-2 rounded-(--radius-pill) border-0 bg-[#38bdf8] px-4 text-[13px] font-semibold text-[#04202f] transition-colors hover:bg-[#7dd3fc] motion-reduce:transition-none", RING);
const QUIET = cn("inline-flex min-h-10 cursor-pointer items-center justify-center gap-1.5 rounded-(--radius-pill) border border-[#34486b] bg-transparent px-3 text-[13px] font-medium text-[#e6edf7] transition-colors hover:bg-[#1c2a45] motion-reduce:transition-none", RING);
const MUTED = "text-[#9aabc6]";
const WRONG = "text-[#fca5a5]";
// Only for values that are not real yet: forecast points and the hours still planned.
const forecastHatch = "repeating-linear-gradient(45deg,#38bdf880 0 2px,transparent 2px 5px)";

const STATES: Record<WorkDashboardState, { label: string; color: string; text: string; icon: typeof IconClock }> = {
  todo: { label: "To do", color: "#7c8db0", text: "text-[#b6c3da]", icon: IconCircleDashed },
  doing: { label: "In progress", color: "#38bdf8", text: "text-[#7dd3fc]", icon: IconProgress },
  review: { label: "In review", color: "#818cf8", text: "text-[#b4bcfc]", icon: IconEye },
  blocked: { label: "Blocked", color: "#f87171", text: WRONG, icon: IconAlertTriangle },
  done: { label: "Done", color: "#2dd4bf", text: "text-[#5eead4]", icon: IconCircleCheck },
};
const STATE_ORDER: WorkDashboardState[] = ["todo", "doing", "review", "blocked", "done"];
const ENTRY_ICONS = { meeting: IconUsers, review: IconEye, focus: IconTargetArrow } as const;

const utc = (iso: string) => new Date(`${iso}T00:00:00Z`);
const shortDate = (iso: string) => new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", timeZone: "UTC" }).format(utc(iso));
const weekday = (iso: string) => new Intl.DateTimeFormat("en-GB", { weekday: "short", timeZone: "UTC" }).format(utc(iso));
const longDate = (iso: string) => new Intl.DateTimeFormat("en-GB", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" }).format(utc(iso));
const number = (value: number) => value.toLocaleString("en-GB", { maximumFractionDigits: 1 });
const initials = (name: string) => name.split(/\s+/).map((part) => part[0]).slice(0, 2).join("").toUpperCase();
const duration = (seconds: number) => {
  const whole = Math.floor(seconds);
  const pad = (value: number) => String(value).padStart(2, "0");
  return `${Math.floor(whole / 3600)}:${pad(Math.floor(whole / 60) % 60)}:${pad(whole % 60)}`;
};

function Panel({ title, aside, className, children }: { title: string; aside?: React.ReactNode; className?: string; children: React.ReactNode }) {
  const id = React.useId();
  return (
    <section aria-labelledby={id} className={cn("flex min-w-0 flex-col rounded-lg border border-[#223250] bg-[#111a2d] p-4", className)}>
      <div className="flex min-h-8 flex-wrap items-center justify-between gap-x-3 gap-y-1">
        <h3 id={id} className="m-0 text-[14px] font-semibold text-[#e6edf7]">{title}</h3>
        {aside ? <div className={cn("text-xs", MUTED)}>{aside}</div> : null}
      </div>
      {children}
    </section>
  );
}

function StateTag({ state }: { state: WorkDashboardState }) {
  const { label, text, icon: Icon } = STATES[state];
  return (
    <span className={cn("inline-flex items-center gap-1.5 whitespace-nowrap", text)}>
      <Icon aria-hidden="true" className="size-3.5 shrink-0" />
      {label}
    </span>
  );
}

const CHART = { height: 220, left: 30, right: 12, top: 12, bottom: 26 };

/** Finished points as a solid line against the cycle's scope, then the pace carried on, hatched. */
function BurnUp({ cycle, done }: { cycle: WorkDashboardCycle; done: number[] }) {
  const id = React.useId().replace(/:/g, "");
  const { height, left, right, top, bottom } = CHART;
  // The drawing is as wide as its box, so its labels keep their size on a phone.
  const box = React.useRef<HTMLDivElement>(null);
  const [width, setWidth] = React.useState(600);
  React.useEffect(() => {
    const element = box.current;
    if (!element || typeof ResizeObserver === "undefined") return;
    const watch = new ResizeObserver(([entry]) => {
      if (entry?.contentRect.width) setWidth(Math.round(entry.contentRect.width));
    });
    watch.observe(element);
    return () => watch.disconnect();
  }, []);
  const every = width < 420 ? 3 : 1;
  const last = done.length - 1;
  const scope = cycle.scope[cycle.scope.length - 1] ?? 0;
  const current = done[last] ?? 0;
  const pace = last > 0 ? (current - (done[0] ?? 0)) / last : 0;
  const forecast = cycle.days.slice(last).map((_, step) => Math.min(scope, current + pace * step));
  const end = forecast[forecast.length - 1] ?? current;
  const ceiling = Math.max(10, Math.ceil((Math.max(scope, ...cycle.scope) * 1.12) / 10) * 10);
  const x = (day: number) => left + (day / Math.max(cycle.days.length - 1, 1)) * (width - left - right);
  const y = (points: number) => top + (1 - points / ceiling) * (height - top - bottom);
  const line = (values: number[], from = 0) => values.map((value, at) => `${at ? "L" : "M"}${x(at + from)} ${y(value)}`).join("");
  // Scope runs on at today's figure to the end of the cycle.
  const scopeLine = line(cycle.days.map((_, day) => cycle.scope[day] ?? scope));
  const short = Math.round(scope - end);
  const lastDay = cycle.days[cycle.days.length - 1] ?? "";
  const verdict = short > 0 ? `${number(Math.round(end))} of ${scope} by ${weekday(lastDay)}, ${short} short` : `All ${scope} by ${weekday(lastDay)}`;
  const ticks = [0, ceiling / 2, ceiling];

  return (
    <>
      <div className="mt-2 flex flex-wrap items-end justify-between gap-3">
        <p className="m-0">
          <span className="text-[30px] leading-none font-semibold tracking-[-0.03em]" style={DISPLAY}>{current}</span>
          <span className={cn("ms-2 text-xs", MUTED)}>of {scope} points done, {number(pace)} a day</span>
        </p>
        <p className={cn("m-0 inline-flex items-center gap-1.5 rounded-sm border px-2 py-1 text-xs font-medium", short > 0 ? cn("border-[#7f3a45]", WRONG) : "border-[#1f5f5c] text-[#5eead4]")}>
          {short > 0 ? <IconAlertTriangle aria-hidden="true" className="size-3.5" /> : <IconCircleCheck aria-hidden="true" className="size-3.5" />}
          Forecast: {verdict}
        </p>
      </div>
      <div ref={box} className="mt-3 flex min-w-0 flex-1 flex-col justify-center overflow-hidden">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          height={height}
          role="img"
          aria-label={`Burn-up for ${cycle.name}: ${current} of ${scope} points done. Forecast: ${verdict}.`}
          className="block w-full text-[#9aabc6]"
        >
          <defs>
            <pattern id={`${id}-hatch`} patternUnits="userSpaceOnUse" width="7" height="7" patternTransform="rotate(45)">
              <rect width="2.5" height="7" fill="#38bdf8" fillOpacity="0.38" />
            </pattern>
          </defs>
          {ticks.map((tick) => (
            <g key={tick}>
              <line x1={left} x2={width - right} y1={y(tick)} y2={y(tick)} stroke="#223250" />
              <text x={left - 8} y={y(tick) + 4} textAnchor="end" fontSize="12" fill="currentColor">{tick}</text>
            </g>
          ))}
          <path d={`${line(done)}L${x(last)} ${y(0)}L${x(0)} ${y(0)}Z`} fill="#38bdf8" fillOpacity="0.16" />
          {forecast.length > 1 ? (
            <>
              <path d={`${line(forecast, last)}L${x(cycle.days.length - 1)} ${y(0)}L${x(last)} ${y(0)}Z`} fill={`url(#${id}-hatch)`} />
              <path d={line(forecast, last)} fill="none" stroke="#38bdf8" strokeWidth="2" strokeDasharray="5 5" />
            </>
          ) : null}
          <path d={scopeLine} fill="none" stroke="#a5b4d4" strokeWidth="1.5" />
          <path d={line(done)} fill="none" stroke="#38bdf8" strokeWidth="2.5" strokeLinejoin="round" />
          <line x1={x(last)} x2={x(last)} y1={top} y2={y(0)} stroke="#7c8db0" />
          {cycle.days.map((day, at) =>
            at === last || (at % every === 0 && (every === 1 || Math.abs(at - last) > 1)) ? (
              <text key={day} x={x(at)} y={height - 6} textAnchor={at === cycle.days.length - 1 ? "end" : "middle"} fontSize="12" fill={at === last ? "#e6edf7" : "currentColor"} fontWeight={at === last ? 600 : 400}>
                {at === last ? "Today" : Number(day.slice(8))}
              </text>
            ) : null,
          )}
        </svg>
      </div>
      <ul className={cn("m-0 mt-2 flex list-none flex-wrap gap-x-4 gap-y-1 p-0 text-xs", MUTED)}>
        <li className="flex items-center gap-1.5"><i aria-hidden="true" className="h-0.5 w-4 bg-[#38bdf8]" />Done</li>
        <li className="flex items-center gap-1.5"><i aria-hidden="true" className="h-0.5 w-4 bg-[#a5b4d4]" />Scope</li>
        <li className="flex items-center gap-1.5"><i aria-hidden="true" className="size-3 rounded-xs border border-[#38bdf8]" style={{ background: forecastHatch }} />Forecast</li>
      </ul>
    </>
  );
}

function WorkDashboard({ title = "Your work", organisation, person, today, items, focusId, schedule, reviews, cycle, week, upcoming, focusSlot, onFocusDone, onReview, onNudge, onBookFocus, className, ...props }: WorkDashboardProps) {
  const [finished, setFinished] = React.useState<string[]>([]);
  const [ticked, setTicked] = React.useState<Record<string, boolean>>({});
  const [running, setRunning] = React.useState<{ id: string; since: number } | null>(null);
  const [spent, setSpent] = React.useState<Record<string, number>>({});
  const [now, setNow] = React.useState(0);
  const [opened, setOpened] = React.useState<string[]>([]);
  const [nudged, setNudged] = React.useState<string[]>([]);
  const [booked, setBooked] = React.useState(false);
  const [filter, setFilter] = React.useState<"open" | "all" | WorkDashboardState>("open");

  React.useEffect(() => {
    if (!running) return;
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, [running]);

  const all = items.map((item) => (finished.includes(item.id) ? { ...item, state: "done" as const } : item));
  const open = all.filter((item) => item.state !== "done");
  const focus =
    open.find((item) => item.id === focusId && item.state !== "blocked") ??
    open.find((item) => item.state === "doing") ??
    open.find((item) => item.state === "todo");
  const counts = STATE_ORDER.map((state) => ({ state, count: all.filter((item) => item.state === state).length }));
  const blocked = all.filter((item) => item.state === "blocked");
  const dueToday = open.filter((item) => item.due === today).length;
  const overdue = open.filter((item) => item.due < today).length;
  const waiting = reviews.filter((review) => !opened.includes(review.id)).length;
  const logged = week.reduce((sum, day) => sum + day.logged, 0);
  const planned = week.reduce((sum, day) => sum + day.planned, 0);
  const longest = Math.max(...week.map((day) => day.logged + day.planned), 1);
  const added = items.filter((item) => item.state !== "done" && finished.includes(item.id)).reduce((sum, item) => sum + item.points, 0);
  const done = cycle.done.map((points, day) => (day === cycle.done.length - 1 ? points + added : points));
  const scope = cycle.scope[cycle.scope.length - 1] ?? 0;
  const doneNow = done[done.length - 1] ?? 0;
  const daysLeft = cycle.days.length - cycle.done.length;

  const entries: WorkDashboardEntry[] = [
    ...schedule,
    ...(booked && focusSlot ? [{ id: "focus-block", time: focusSlot.start, title: "Focus block", detail: `Until ${focusSlot.end}${focus ? `, ${focus.id}` : ""}`, kind: "focus" as const }] : []),
  ].sort((a, b) => a.time.localeCompare(b.time));

  const shown = all
    .filter((item) => (filter === "all" ? true : filter === "open" ? item.state !== "done" : item.state === filter))
    .sort((a, b) => a.due.localeCompare(b.due));
  const filterOptions = [
    { value: "open", label: `Open (${open.length})` },
    { value: "all", label: `All (${all.length})` },
    ...counts.map(({ state, count }) => ({ value: state, label: `${STATES[state].label} (${count})` })),
  ];

  const ticking = Boolean(focus && running?.id === focus.id);
  const seconds = focus
    ? (focus.loggedMinutes ?? 0) * 60 + (spent[focus.id] ?? 0) + (ticking && running ? Math.max(0, now - running.since) / 1000 : 0)
    : 0;
  const stopTimer = () => {
    if (!running) return;
    const extra = (Date.now() - running.since) / 1000;
    setSpent((was) => ({ ...was, [running.id]: (was[running.id] ?? 0) + extra }));
    setRunning(null);
  };
  const toggleTimer = () => {
    if (!focus) return;
    if (ticking) return stopTimer();
    stopTimer();
    const at = Date.now();
    setNow(at);
    setRunning({ id: focus.id, since: at });
  };
  const steps = (focus?.steps ?? []).map((step, at) => {
    const key = `${focus?.id}-${at}`;
    return { key, label: step.label, done: ticked[key] ?? Boolean(step.done) };
  });
  const stepsDone = steps.filter((step) => step.done).length;
  const lastFinished = items.find((item) => item.id === finished[finished.length - 1]);

  const stats: { label: string; value: string; note: string; wrong?: boolean }[] = [
    { label: "Open items", value: String(open.length), note: `${all.length - open.length} done this cycle` },
    { label: "Due today", value: String(dueToday), note: overdue ? `${overdue} overdue` : "Nothing overdue", wrong: overdue > 0 },
    { label: "Reviews for you", value: String(waiting), note: opened.length ? `${opened.length} started` : "None started yet" },
    { label: "Blocked", value: String(blocked.length), note: blocked.length ? "Waiting on others" : "Nothing stuck", wrong: blocked.length > 0 },
    { label: "Logged this week", value: `${number(logged)} h`, note: `${number(planned)} h still planned` },
    { label: "Cycle points", value: `${doneNow}/${scope}`, note: `${daysLeft} working ${daysLeft === 1 ? "day" : "days"} left` },
  ];

  const dueText = (item: WorkDashboardItem) => {
    if (item.state !== "done" && item.due < today) return <span className={cn("inline-flex items-center gap-1", WRONG)}><IconAlertTriangle aria-hidden="true" className="size-3.5" />Overdue, {shortDate(item.due)}</span>;
    if (item.due === today) return <span className="font-semibold text-[#e6edf7]">Today</span>;
    return shortDate(item.due);
  };

  return (
    <section
      {...props}
      data-slot="work-dashboard"
      className={cn("@container w-full min-w-0 overflow-hidden rounded-lg bg-[#0a1020] text-[13px] leading-[1.45] text-[#e6edf7] [color-scheme:dark]", className)}
    >
      <div className="grid grid-cols-[minmax(0,1fr)] gap-3 p-3 @2xl:p-5">
        <header className="flex flex-wrap items-center justify-between gap-3 px-1">
          <div className="min-w-0">
            <h2 className="m-0 text-[22px] leading-tight font-semibold tracking-[-0.02em] text-[#e6edf7]" style={DISPLAY}>{title}</h2>
            <p className={cn("m-0", MUTED)}>{organisation}, {cycle.name}</p>
          </div>
          <div className="flex items-center gap-3">
            <div className="text-right">
              <p className="m-0 font-medium">{person}</p>
              <p className={cn("m-0 text-xs", MUTED)}>{longDate(today)}</p>
            </div>
            <span aria-hidden="true" className="grid size-9 shrink-0 place-items-center rounded-full bg-[#1e3a5f] text-xs font-semibold text-[#cfe8ff]">{initials(person)}</span>
          </div>
        </header>

        <div className="grid grid-cols-[minmax(0,1fr)] gap-3 @4xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
          <section aria-label="Focus now" className="flex min-w-0 flex-col rounded-lg border border-[#2c5578] bg-[#10233c] p-4 @2xl:p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="m-0 inline-flex items-center gap-2 text-[14px] font-semibold text-[#7dd3fc]"><IconTargetArrow aria-hidden="true" className="size-4" />Focus now</h3>
              {focus ? <p className="m-0 text-xs text-[#b4c6e0]">{focus.id}, {focus.project}, {focus.points} {focus.points === 1 ? "point" : "points"}, {focus.due === today ? "due today" : `due ${shortDate(focus.due)}`}</p> : null}
            </div>
            {focus ? (
              <div className="mt-3 grid flex-1 grid-cols-[minmax(0,1fr)] gap-4 @2xl:grid-cols-[minmax(0,1fr)_auto]">
                <div className="min-w-0">
                  <p className="m-0 text-[22px] leading-[1.2] font-semibold tracking-[-0.02em] text-balance @2xl:text-[26px]" style={DISPLAY}>{focus.title}</p>
                  {steps.length ? (
                    <>
                      <p className="m-0 mt-3 text-xs text-[#b4c6e0]">{stepsDone} of {steps.length} steps</p>
                      <div aria-hidden="true" className="mt-1.5 flex gap-1">
                        {steps.map((step, at) => <i key={step.key} className={cn("h-1.5 flex-1 rounded-xs", at < stepsDone ? "bg-[#38bdf8]" : "bg-[#2a4566]")} />)}
                      </div>
                      <ul className="m-0 mt-2 list-none p-0">
                        {steps.map((step) => (
                          <li key={step.key}>
                            <label className="flex min-h-8 cursor-pointer items-center gap-2.5">
                              <input type="checkbox" checked={step.done} onChange={(event) => setTicked((was) => ({ ...was, [step.key]: event.target.checked }))} className={cn("size-4 shrink-0 accent-[#38bdf8]", RING)} />
                              <span className={cn(step.done && "text-[#9fb4d2] line-through")}>{step.label}</span>
                            </label>
                          </li>
                        ))}
                      </ul>
                    </>
                  ) : null}
                </div>
                <div className="flex flex-col justify-between gap-3 @2xl:items-end">
                  <div className="@2xl:text-right">
                    <p className="m-0 text-[34px] leading-none font-semibold tracking-[-0.02em] tabular-nums" style={DISPLAY}>{duration(seconds)}</p>
                    <p className="m-0 mt-1 text-xs text-[#b4c6e0]">{ticking ? "Timer running" : "Time on this item"}</p>
                  </div>
                  <div className="flex flex-wrap gap-2 @2xl:justify-end">
                    <button type="button" className={PRIMARY} onClick={toggleTimer}>
                      {ticking ? <IconPlayerPauseFilled aria-hidden="true" className="size-3.5" /> : <IconPlayerPlayFilled aria-hidden="true" className="size-3.5" />}
                      {ticking ? "Pause" : "Start timer"}
                    </button>
                    <button
                      type="button"
                      className={QUIET}
                      onClick={() => {
                        stopTimer();
                        setFinished((was) => [...was, focus.id]);
                        onFocusDone?.(focus.id);
                      }}
                    >
                      <IconCheck aria-hidden="true" className="size-4" />Mark done
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <p className="m-0 mt-4 flex-1 text-[18px] font-semibold">Nothing left to pick up. Every item you can work on is done.</p>
            )}
            <div role="status">
              {lastFinished ? (
                <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[#2c5578] pt-2">
                  <span className="text-[#5eead4]">{lastFinished.id} marked done</span>
                  <button type="button" className={QUIET} onClick={() => setFinished((was) => was.slice(0, -1))}>
                    <IconArrowBackUp aria-hidden="true" className="size-4" />Undo
                  </button>
                </div>
              ) : null}
            </div>
          </section>

          <Panel title="Up next today" aside={`${entries.length} planned`}>
            <ol className="m-0 mt-2 list-none p-0">
              {entries.map((entry) => {
                const Icon = ENTRY_ICONS[entry.kind];
                return (
                  <li key={entry.id} className="grid grid-cols-[44px_28px_minmax(0,1fr)] items-center gap-2.5 border-t border-[#223250] py-2.5 first:border-t-0">
                    <span className="font-medium tabular-nums">{entry.time}</span>
                    <span className={cn("grid size-7 place-items-center rounded-sm", entry.kind === "focus" ? "bg-[#38bdf8] text-[#04202f]" : "bg-[#1c2a45] text-[#a9c4ee]")}>
                      <Icon aria-hidden="true" className="size-4" />
                    </span>
                    <span className="min-w-0">
                      <span className="block truncate font-medium">{entry.title}</span>
                      <span className={cn("block truncate text-xs", MUTED)}>{entry.detail}</span>
                    </span>
                  </li>
                );
              })}
            </ol>
          </Panel>
        </div>

        <dl className="m-0 grid grid-cols-2 gap-px overflow-hidden rounded-lg border border-[#223250] bg-[#223250] @2xl:grid-cols-3 @5xl:grid-cols-6">
          {stats.map((stat) => (
            <div key={stat.label} className="min-w-0 bg-[#111a2d] px-4 py-3">
              <dt className={cn("text-xs", MUTED)}>{stat.label}</dt>
              <dd className="m-0 text-[24px] leading-[1.25] font-semibold tracking-[-0.02em] tabular-nums" style={DISPLAY}>{stat.value}</dd>
              <dd className={cn("m-0 flex items-center gap-1 text-xs", stat.wrong ? WRONG : MUTED)}>
                {stat.wrong ? <IconAlertTriangle aria-hidden="true" className="size-3.5 shrink-0" /> : null}
                {stat.note}
              </dd>
            </div>
          ))}
        </dl>

        <div className="grid grid-cols-[minmax(0,1fr)] gap-3 @4xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
          <Panel title="Cycle burn-up" aside={`${shortDate(cycle.days[0] ?? today)} to ${shortDate(cycle.days[cycle.days.length - 1] ?? today)}`}>
            <BurnUp cycle={cycle} done={done} />
          </Panel>
          <Panel title="Items by state" aside={`${all.length} items`}>
            <div aria-hidden="true" className="mt-3 flex h-3 gap-0.5 overflow-hidden rounded-sm">
              {counts.filter(({ count }) => count > 0).map(({ state, count }) => (
                <i key={state} style={{ flexGrow: count, background: STATES[state].color }} />
              ))}
            </div>
            <ul className="m-0 mt-3 flex flex-1 list-none flex-col justify-between p-0">
              {counts.map(({ state, count }) => (
                <li key={state} className="border-t border-[#223250] first:border-t-0">
                  <button
                    type="button"
                    aria-pressed={filter === state}
                    onClick={() => setFilter(filter === state ? "open" : state)}
                    className={cn("flex min-h-10 w-full cursor-pointer items-center gap-2.5 rounded-sm border-0 bg-transparent px-1.5 text-left text-[13px] text-[#e6edf7] hover:bg-[#1c2a45] aria-pressed:bg-[#1c2a45]", RING)}
                  >
                    <i aria-hidden="true" className="size-2.5 shrink-0 rounded-xs" style={{ background: STATES[state].color }} />
                    <span className="flex-1">{STATES[state].label}</span>
                    <span className="font-semibold tabular-nums">{count}</span>
                    <span className={cn("w-10 text-right text-xs tabular-nums", MUTED)}>{Math.round((count / Math.max(all.length, 1)) * 100)}%</span>
                  </button>
                </li>
              ))}
            </ul>
          </Panel>
        </div>

        <div className="grid grid-cols-[minmax(0,1fr)] gap-3 @4xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
          <Panel
            title="Assigned to you"
            aside={
              <MenuSelect
                label="Show items"
                align="end"
                options={filterOptions}
                value={filter}
                onChange={(value) => setFilter(value as typeof filter)}
                className="border-[#34486b] bg-[#0d1628] text-[#e6edf7] focus-visible:outline-[#bae6fd]"
                menuClassName="border-[#34486b] bg-[#16223a] text-[#e6edf7]"
              />
            }
          >
            <table className="mt-2 block w-full border-collapse text-left @2xl:table @2xl:table-fixed">
              <caption className="sr-only">Items assigned to {person}, soonest due first</caption>
              <thead className="sr-only @2xl:not-sr-only @2xl:table-header-group">
                <tr className={cn("text-xs", MUTED)}>
                  <th scope="col" className="py-2 pr-3 font-medium">Item</th>
                  <th scope="col" className="w-[118px] py-2 pr-3 font-medium">State</th>
                  <th scope="col" className="w-[76px] py-2 pr-3 font-medium">Priority</th>
                  <th scope="col" className="w-[52px] py-2 pr-3 text-right font-medium">Points</th>
                  <th scope="col" className="w-[132px] py-2 font-medium">Due</th>
                </tr>
              </thead>
              <tbody className="block @2xl:table-row-group">
                {shown.map((item) => (
                  <tr key={item.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-[#223250] py-2.5 @2xl:table-row @2xl:py-0">
                    <th scope="row" className="block w-full min-w-0 font-normal @2xl:table-cell @2xl:w-auto @2xl:py-2 @2xl:pr-3">
                      <span className="block font-medium">{item.title}</span>
                      <span className={cn("block text-xs", MUTED)}>{item.id}, {item.project}</span>
                    </th>
                    <td className="block p-0 text-xs @2xl:table-cell @2xl:pr-3"><StateTag state={item.state} /></td>
                    <td className={cn("block p-0 text-xs capitalize @2xl:table-cell @2xl:pr-3", item.priority === "high" ? "font-semibold text-[#e6edf7]" : MUTED)}>
                      {item.priority ?? "normal"}<span className="@2xl:hidden"> priority</span>
                    </td>
                    <td className={cn("block p-0 text-xs tabular-nums @2xl:table-cell @2xl:pr-3 @2xl:text-right", MUTED)}>{item.points}<span className="@2xl:hidden"> pts</span></td>
                    <td className={cn("block p-0 text-xs @2xl:table-cell", MUTED)}>{dueText(item)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {shown.length === 0 ? <p className={cn("m-0 border-t border-[#223250] py-6 text-center", MUTED)}>No items in this state.</p> : null}
          </Panel>

          <div className="flex min-w-0 flex-col gap-3">
            <Panel title="Review queue" aside={`${waiting} waiting`}>
              <ul className="m-0 mt-1 list-none p-0">
                {reviews.map((review) => (
                  <li key={review.id} className="flex items-center gap-2.5 border-t border-[#223250] py-2.5 first:border-t-0">
                    <span aria-hidden="true" className="grid size-8 shrink-0 place-items-center rounded-full bg-[#243757] text-[11px] font-semibold text-[#cfe0fb]">{initials(review.author)}</span>
                    <span className="min-w-0 flex-1">
                      <span className="block font-medium">{review.title}</span>
                      <span className={cn("block text-xs", MUTED)}>{review.author}, {review.size}, waiting {review.waiting}</span>
                    </span>
                    {opened.includes(review.id) ? (
                      <span className="inline-flex shrink-0 items-center gap-1 text-xs text-[#5eead4]"><IconEye aria-hidden="true" className="size-3.5" />Started</span>
                    ) : (
                      <button
                        type="button"
                        aria-label={`Review ${review.title}`}
                        className={cn(QUIET, "shrink-0")}
                        onClick={() => {
                          setOpened((was) => [...was, review.id]);
                          onReview?.(review.id);
                        }}
                      >
                        Review
                      </button>
                    )}
                  </li>
                ))}
              </ul>
            </Panel>
            <Panel title="Blocked" className="flex-1" aside={blocked.length ? <span className={cn("inline-flex items-center gap-1", WRONG)}><IconAlertTriangle aria-hidden="true" className="size-3.5" />{blocked.length} stuck</span> : "None"}>
              <ul className="m-0 mt-1 list-none p-0">
                {blocked.map((item) => (
                  <li key={item.id} className="border-t border-[#223250] py-2.5 first:border-t-0">
                    <p className="m-0 font-medium">{item.title}</p>
                    {item.blocker ? <p className={cn("m-0 mt-0.5 text-xs", WRONG)}>{item.blocker.reason}</p> : null}
                    <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2">
                      <span className={cn("text-xs", MUTED)}>{item.id}{item.blocker ? `, on ${item.blocker.owner} since ${shortDate(item.blocker.since)}` : ""}</span>
                      {nudged.includes(item.id) ? (
                        <span className="inline-flex min-h-10 items-center gap-1 text-xs text-[#5eead4]"><IconCheck aria-hidden="true" className="size-3.5" />Nudge sent</span>
                      ) : (
                        <button
                          type="button"
                          aria-label={`Nudge about ${item.id}`}
                          className={QUIET}
                          onClick={() => {
                            setNudged((was) => [...was, item.id]);
                            onNudge?.(item.id);
                          }}
                        >
                          <IconBellRinging aria-hidden="true" className="size-4" />Nudge
                        </button>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            </Panel>
          </div>
        </div>

        <div className={cn("grid grid-cols-[minmax(0,1fr)] gap-3 @2xl:grid-cols-2", focusSlot && "@4xl:grid-cols-3")}>
          <Panel title="Time logged" aside={`${number(logged)} of ${number(logged + planned)} h`}>
            <ul className="m-0 mt-3 flex min-h-[150px] flex-1 list-none gap-2 p-0">
              {week.map((day) => (
                <li key={day.label} className="flex min-w-0 flex-1 flex-col items-center gap-1.5">
                  <span className="sr-only">{day.label}: {number(day.logged)} hours logged, {number(day.planned)} planned</span>
                  <span aria-hidden="true" className="text-xs font-medium tabular-nums">{number(day.logged + day.planned)}</span>
                  <span aria-hidden="true" className="flex w-full max-w-10 flex-1 flex-col justify-end gap-0.5">
                    {day.planned > 0 ? <i className="block rounded-xs border border-[#38bdf8]" style={{ height: `${(day.planned / longest) * 100}%`, background: forecastHatch }} /> : null}
                    {day.logged > 0 ? <i className="block rounded-xs bg-[#38bdf8]" style={{ height: `${(day.logged / longest) * 100}%` }} /> : null}
                  </span>
                  <span aria-hidden="true" className={cn("text-xs", MUTED)}>{day.label}</span>
                </li>
              ))}
            </ul>
            <ul className={cn("m-0 mt-3 flex list-none gap-4 p-0 text-xs", MUTED)}>
              <li className="flex items-center gap-1.5"><i aria-hidden="true" className="size-3 rounded-xs bg-[#38bdf8]" />Logged</li>
              <li className="flex items-center gap-1.5"><i aria-hidden="true" className="size-3 rounded-xs border border-[#38bdf8]" style={{ background: forecastHatch }} />Planned</li>
            </ul>
          </Panel>

          <Panel title="Coming up" aside={<IconCalendarEvent aria-hidden="true" className="size-4" />}>
            <ul className="m-0 mt-1 list-none p-0">
              {upcoming.map((date) => (
                <li key={date.id} className="flex items-center gap-3 border-t border-[#223250] py-2.5 first:border-t-0">
                  <time dateTime={date.date} className="grid w-11 shrink-0 justify-items-center rounded-sm bg-[#1c2a45] py-1 leading-tight">
                    <span className="text-[11px] text-[#b4c6e0]">{weekday(date.date)}</span>
                    <span className="text-[15px] font-semibold">{Number(date.date.slice(8))}</span>
                  </time>
                  <span className="min-w-0">
                    <span className="block font-medium">{date.title}</span>
                    <span className={cn("block text-xs", MUTED)}>{date.detail}</span>
                  </span>
                </li>
              ))}
            </ul>
          </Panel>

          {focusSlot ? (
            <section aria-label="Focus block" className="flex min-w-0 flex-col justify-between gap-4 rounded-lg border border-[#2c5578] bg-[#10233c] p-5 @2xl:col-span-2 @4xl:col-span-1">
              <div>
                <IconTargetArrow aria-hidden="true" className="size-7 text-[#7dd3fc]" />
                <h3 className="m-0 mt-3 text-[20px] leading-[1.2] font-semibold tracking-[-0.02em] text-balance text-[#e6edf7]" style={DISPLAY}>
                  {booked ? `Held for you until ${focusSlot.end}` : `You have ${focusSlot.length} free at ${focusSlot.start}`}
                </h3>
                <p className="m-0 mt-2 text-[#b4c6e0]">
                  {booked
                    ? `The block starts at ${focusSlot.start} and is now in today's list.`
                    : `Hold ${focusSlot.start} to ${focusSlot.end}${focus ? ` for ${focus.id}` : ""} before someone books over it.`}
                </p>
              </div>
              <button
                type="button"
                className={booked ? QUIET : PRIMARY}
                onClick={() => {
                  setBooked(!booked);
                  if (!booked) onBookFocus?.({ start: focusSlot.start, end: focusSlot.end, itemId: focus?.id });
                }}
              >
                {booked ? <IconArrowBackUp aria-hidden="true" className="size-4" /> : <IconClock aria-hidden="true" className="size-4" />}
                {booked ? "Release the block" : "Hold the focus block"}
              </button>
            </section>
          ) : null}
        </div>
      </div>
    </section>
  );
}

export { WorkDashboard };

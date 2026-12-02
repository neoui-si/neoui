"use client";

import * as React from "react";
import { IconCheck } from "@tabler/icons-react";

import { cn } from "@/lib/utils";
import { HeroMotionStyles } from "./hero-motion";
import { NumberTicker } from "./number-ticker";

/**
 * neo/ui: a claim on the left and a bento of tiles on the right, with one real decision in the bar
 * along the bottom. Accepting turns the bar to a confirmation, takes one off the swaps count and offers
 * an undo, on the same button, so focus stays put. Nothing is sent anywhere unless onAccept does it.
 */
export interface HeroTabsAction {
  label: string;
  href?: string;
  onClick?: () => void;
}
export interface HeroTabsDay {
  /** The letter on the tile. */
  short: string;
  /** Read out in its place. */
  name: string;
}
export interface HeroTabsRequest {
  /** The question in the bar. */
  message: string;
  acceptLabel: string;
  /** Replaces the question once accepted. */
  confirmation: string;
  undoLabel: string;
  onAccept?: () => void;
  onUndo?: () => void;
}
export interface HeroTabsProps extends Omit<React.ComponentProps<"section">, "children" | "title"> {
  name: string;
  title: string;
  description: React.ReactNode;
  action: HeroTabsAction;
  week: {
    label: string;
    note: string;
    days: HeroTabsDay[];
    /** Index of the day to highlight. */
    today: number;
  };
  /** Behind the tall tile. */
  image: string;
  /** The tall tile's figure, as a percentage, and its label. */
  filled: { value: number; label: string };
  /** The count on the yellow tile, before any swap is accepted. */
  swaps: number;
  swapsLabel: { one: string; other: string };
  tonight: {
    label: string;
    count: number;
    unit: string;
    /** Initials with a colour dark enough to hold white text. */
    people: { initials: string; color: string }[];
  };
  request?: HeroTabsRequest;
}

const DISPLAY = { fontFamily: '"Mona Sans Variable", var(--neo-font-sans, inherit)' } as const;
const RING = "outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-solid";
const delay = (seconds: number) => ({ "--hd": `${seconds}s` }) as React.CSSProperties;

function HeroTabs({ name, title, description, action, week, image, filled, swaps, swapsLabel, tonight, request, className, style, ...props }: HeroTabsProps) {
  const [accepted, setAccepted] = React.useState(false);
  const count = accepted ? Math.max(swaps - 1, 0) : swaps;
  const answer = () => {
    if (accepted) request?.onUndo?.();
    else request?.onAccept?.();
    setAccepted(!accepted);
  };
  const actionClass = cn("mt-[22px] inline-flex min-h-[46px] w-max max-w-full items-center rounded-2xl bg-[#16140f] px-5 text-[15px] font-semibold text-white outline-[#16140f] hover:bg-[#35322a]", RING);

  return (
    <section
      data-slot="hero-tabs"
      className={cn("@container relative isolate w-full min-w-0 overflow-hidden rounded-4xl text-[#16140f]", className)}
      style={{ background: "#f7f6f2", ...style }}
      {...props}
    >
      <HeroMotionStyles />
      <div className="grid gap-8 p-5 @3xl:p-10 @4xl:min-h-[600px] @4xl:grid-cols-[minmax(0,400px)_minmax(0,1fr)] @4xl:gap-9">
        <div className="neo-rise flex min-w-0 flex-col" style={delay(0)}>
          <p className="text-[17px] leading-[1.3] font-semibold" style={DISPLAY}>{name}</p>
          <h2 className="mt-8 text-[38px] leading-[1.02] font-semibold tracking-[-0.04em] text-balance @3xl:text-[58px] @4xl:mt-auto" style={DISPLAY}>{title}</h2>
          <p className="mt-3.5 text-[16px] leading-[1.5] text-[#5f5a4f]">{description}</p>
          {action.href ? (
            <a href={action.href} onClick={action.onClick} className={actionClass}>{action.label}</a>
          ) : (
            <button type="button" onClick={action.onClick} className={cn("cursor-pointer", actionClass)}>{action.label}</button>
          )}
        </div>
        <div className="grid min-w-0 grid-cols-2 gap-3 @4xl:grid-cols-3 @4xl:grid-rows-[1fr_1fr_auto]">
          <div className="neo-rise col-span-2 rounded-3xl bg-white p-[18px]" style={delay(0.08)}>
            <p className="text-[13px] leading-[1.5] text-[#5f5a4f]">{week.label}</p>
            <p className="mt-0.5 text-[13px] leading-[1.5] text-[#5f5a4f]">{week.note}</p>
            <ol className="mt-3.5 grid grid-cols-7 gap-[5px] text-center text-[13px] leading-[1.5]">
              {week.days.map((day, index) => (
                <li
                  key={day.name}
                  aria-current={index === week.today ? "date" : undefined}
                  className={cn("rounded-xl py-[26px]", index === week.today ? "bg-[#16140f] text-white" : "bg-[#f1efe8] text-[#16140f]")}
                >
                  <span aria-hidden="true">{day.short}</span>
                  <span className="sr-only">{day.name}</span>
                </li>
              ))}
            </ol>
          </div>
          <div className="neo-rise relative isolate col-span-2 flex min-h-[200px] flex-col justify-end overflow-hidden rounded-3xl bg-[#04123a] p-[18px] text-white @4xl:col-span-1 @4xl:row-span-2" style={delay(0.16)}>
            <img src={image} alt="" width={1800} height={1012} decoding="async" className="absolute inset-0 -z-10 size-full object-cover" />
            <div aria-hidden="true" className="absolute inset-0 -z-10" style={{ background: "linear-gradient(to top,#020b2ed9,transparent 62%)" }} />
            <p className="text-[52px] leading-[1.02] font-semibold tracking-[-0.04em]" style={DISPLAY}>{`${filled.value}%`}</p>
            <p className="text-[13.5px] leading-[1.5]">{filled.label}</p>
          </div>
          <div className="neo-rise rounded-3xl bg-[#ffd86b] p-[18px] text-[#16140f]" style={delay(0.16)}>
            <p className="text-[34px] leading-[1.02] font-semibold tracking-[-0.04em]" style={DISPLAY}>
              <NumberTicker className="normal-nums" value={count} />
            </p>
            <p className="text-[13px] leading-[1.5]">{count === 1 ? swapsLabel.one : swapsLabel.other}</p>
          </div>
          <div className="neo-rise rounded-3xl bg-white p-[18px]" style={delay(0.16)}>
            <div aria-hidden="true" className="flex">
              {tonight.people.map((person, index) => (
                <span
                  key={person.initials}
                  className={cn("grid size-[30px] place-items-center rounded-full text-[10.5px] font-semibold text-white shadow-[0_0_0_2px_#fff]", index > 0 && "-ml-1.5")}
                  style={{ background: person.color }}
                >
                  {person.initials}
                </span>
              ))}
            </div>
            <p className="mt-2.5 text-[13px] leading-[1.5] text-[#5f5a4f]">{tonight.label}</p>
            <p className="mt-0.5 text-[22px] leading-[1.02] font-semibold tracking-[-0.04em]" style={DISPLAY}>{`${tonight.count} ${tonight.unit}`}</p>
          </div>
          {request ? (
            <div
              data-accepted={accepted || undefined}
              className={cn("neo-rise col-span-2 flex flex-wrap items-center justify-between gap-x-4 gap-y-2.5 rounded-3xl py-3 pr-3 pl-[18px] text-[14px] leading-[1.4] text-white transition-colors duration-200 motion-reduce:transition-none @4xl:col-span-3", accepted ? "bg-[#14532d]" : "bg-[#16140f]")}
              style={delay(0.24)}
            >
              <p aria-live="polite" className="flex min-w-0 flex-1 basis-[200px] items-center gap-2">
                {accepted ? <IconCheck aria-hidden="true" size={16} stroke={2.4} className="shrink-0" /> : null}
                {accepted ? request.confirmation : request.message}
              </p>
              <button
                type="button"
                onClick={answer}
                className={cn(
                  "inline-flex min-h-11 cursor-pointer items-center rounded-2xl px-3.5 text-[14px] font-semibold outline-white",
                  RING,
                  accepted ? "bg-transparent text-white shadow-[inset_0_0_0_1px_#ffffff80] hover:bg-[#ffffff1f]" : "bg-[#fff] text-[#16140f] hover:bg-[#ece9e0]",
                )}
              >
                {accepted ? request.undoLabel : request.acceptLabel}
              </button>
            </div>
          ) : null}
        </div>
      </div>
    </section>
  );
}

export { HeroTabs };

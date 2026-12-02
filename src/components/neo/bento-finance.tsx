"use client";

import * as React from "react";

import { cn } from "@/lib/utils";
import { HeroMotionStyles, useHeroPointer, useOnScreen, useReducedHeroMotion } from "./hero-motion";
import { NumberTicker } from "./number-ticker";

/**
 * neo/ui: a finance bento on a coral and blue stage. The photo tile tilts with the pointer, the balance
 * rolls, its history draws left to right, team bars grow and the latest entries rise in one by one. The
 * stage brings its own colours, so it takes no card look. With motion reduced everything shows finished;
 * with transparency reduced the glass turns solid.
 */
export interface BentoFinanceTeam {
  name: string;
  spend: number;
  /** The bar's colour. Falls back to the stage's four. */
  color?: string;
}
export interface BentoFinanceEntry {
  label: string;
  /** Negative for money out, positive for money in. */
  amount: number;
}
export interface BentoFinanceProps extends Omit<React.ComponentProps<"section">, "children" | "title"> {
  title: string;
  /** The photo behind the headline. */
  image: string;
  limit: { label: string; amount: number; period?: string };
  /** `history` runs oldest to newest and is drawn as the line. */
  balance: { label: string; amount: number; history: number[] };
  teams: { label: string; items: BentoFinanceTeam[] };
  latest: { label: string; items: BentoFinanceEntry[] };
  currency?: string;
}

const DISPLAY = { fontFamily: '"Mona Sans Variable", var(--neo-font-sans, inherit)' } as const;
const BARS = ["#ffb08f", "#ff8a6a", "#8fb0ff", "#5f86f0"];
const LIFT = "transition-[transform,box-shadow] duration-[180ms] ease-out hover:[transform:translateY(-3px)] motion-reduce:transition-none motion-reduce:hover:[transform:none]";
const GLASS =
  "bg-[#14123a8c] shadow-[inset_0_0_0_1px_rgb(255_255_255/0.2),inset_0_1px_0_rgb(255_255_255/0.3)] backdrop-blur-[22px] backdrop-saturate-[1.6] [@media(prefers-reduced-transparency:reduce)]:bg-[#1d1b47] [@media(prefers-reduced-transparency:reduce)]:backdrop-blur-none";
const TILE = cn("relative flex min-w-0 flex-col overflow-hidden rounded-3xl p-[18px] text-white hover:shadow-[inset_0_0_0_1px_rgb(255_255_255/0.42),inset_0_1px_0_rgb(255_255_255/0.45)]", GLASS, LIFT);

function trace(values: number[]) {
  if (values.length < 2) return "";
  const low = Math.min(...values);
  const span = Math.max(...values) - low || 1;
  const points = values.map((value, index) => `${((index / (values.length - 1)) * 600).toFixed(1)} ${(6 + (1 - (value - low) / span) * 98).toFixed(1)}`);
  return `M${points.join(" L")}`;
}

function BentoFinance({ title, image, limit, balance, teams, latest, currency = "GBP", className, style, ...props }: BentoFinanceProps) {
  const stage = useHeroPointer<HTMLElement>();
  const onScreen = useOnScreen(stage);
  const reduced = useReducedHeroMotion();
  const [seen, setSeen] = React.useState(false);
  if (onScreen && !seen) setSeen(true);
  const run = seen || reduced;

  const rise = (delay: number) => ({ "--hd": `${delay}s`, animationPlayState: seen ? "running" : "paused" }) as React.CSSProperties;
  const money = (value: number, options?: Intl.NumberFormatOptions) => new Intl.NumberFormat("en-GB", { style: "currency", currency, ...options }).format(value);
  const line = trace(balance.history);
  const most = Math.max(...teams.items.map((team) => team.spend), 1);

  return (
    <section
      data-slot="bento-finance"
      className={cn("@container relative isolate w-full min-w-0 overflow-hidden rounded-4xl text-white", className)}
      style={{ background: "radial-gradient(60% 80% at 0% 100%, #ff7a59, transparent 70%), radial-gradient(70% 80% at 100% 0%, #1e4fd6, transparent 72%), #21204a", ...style }}
      {...props}
      ref={stage}
    >
      <HeroMotionStyles />
      <div className="grid gap-3 p-3 @xl:grid-cols-2 @4xl:min-h-[640px] @4xl:grid-cols-[1.1fr_1fr_1fr] @4xl:grid-rows-[1fr_1fr] @4xl:p-4">
        <div className={cn("neo-rise group flex aspect-[4/5] min-w-0 @xl:col-span-2 @xl:aspect-[16/10] @4xl:col-span-1 @4xl:row-span-2 @4xl:aspect-auto", LIFT)} style={rise(0)}>
          <div
            className="relative isolate flex min-w-0 flex-1 flex-col justify-between gap-6 overflow-hidden rounded-3xl p-[22px] @4xl:p-[26px]"
            style={{ transform: "perspective(1000px) rotateX(calc(var(--hy, 0) * -3deg)) rotateY(calc(var(--hx, 0) * 4deg))" }}
          >
            <img
              src={image}
              alt=""
              width={1500}
              height={1125}
              decoding="async"
              className="absolute inset-0 -z-10 size-full object-cover"
              style={{ transform: "translate(calc(var(--hx, 0) * -8px), calc(var(--hy, 0) * -6px)) scale(1.06)" }}
            />
            <div aria-hidden="true" className="absolute inset-0 -z-10 bg-[linear-gradient(180deg,#14123a9e_0%,#14123a9e_52%,transparent_74%)] @4xl:bg-[linear-gradient(180deg,#14123a9e_0%,#14123a9e_30%,transparent_48%)]" />
            <span aria-hidden="true" className="pointer-events-none absolute inset-0 rounded-[inherit] shadow-[inset_0_0_0_1px_rgb(255_255_255/0.14)] transition-shadow duration-[180ms] group-hover:shadow-[inset_0_0_0_1px_rgb(255_255_255/0.4)] motion-reduce:transition-none" />
            <h2 className="text-[38px] leading-[1.02] font-semibold tracking-[-0.04em] text-white @4xl:text-[46px]" style={DISPLAY}>
              {title}
            </h2>
            <div className={cn("rounded-3xl px-[18px] py-4 text-white", "bg-[#14123a99] shadow-[inset_0_0_0_1px_rgb(255_255_255/0.2),inset_0_1px_0_rgb(255_255_255/0.3)] backdrop-blur-[22px] backdrop-saturate-[1.6] [@media(prefers-reduced-transparency:reduce)]:bg-[#1d1b47] [@media(prefers-reduced-transparency:reduce)]:backdrop-blur-none")}>
              <p className="text-[13px]">{limit.label}</p>
              <p className="mt-0.5 text-[28px] leading-[1.02] font-semibold tracking-[-0.04em] @4xl:text-[34px]" style={DISPLAY}>
                {money(limit.amount, { maximumFractionDigits: 0 })}
                {limit.period ? ` ${limit.period}` : null}
              </p>
            </div>
          </div>
        </div>

        <div className={cn("neo-rise @xl:col-span-2", TILE)} style={rise(0.08)}>
          <p className="text-[13px] text-[#dcdcf5]">{balance.label}</p>
          <p className="mt-1 text-[38px] leading-[1.02] font-semibold tracking-[-0.04em] @md:text-[52px] @3xl:text-[66px]" style={DISPLAY}>
            <NumberTicker key={seen ? "roll" : "rest"} animateOnMount={seen} value={balance.amount} format="currency" currency={currency} locale="en-GB" formatOptions={{ minimumFractionDigits: 2, maximumFractionDigits: 2 }} className="normal-nums" />
          </p>
          <div aria-hidden="true" className="relative mt-2.5 min-h-[110px] flex-1">
            <svg
              viewBox="0 0 600 110"
              preserveAspectRatio="none"
              className="absolute inset-0 size-full transition-[clip-path] delay-200 duration-[1400ms] ease-out motion-reduce:transition-none"
              style={{ clipPath: run ? "inset(-4px)" : "inset(-4px 100% -4px -4px)" }}
            >
              <path d={`${line} L600 110 L0 110Z`} fill="#ffd0b822" />
              <path d={line} fill="none" stroke="#ffd0b8" strokeWidth={2.4} strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
            </svg>
          </div>
        </div>

        <div className={cn("neo-rise", TILE)} style={rise(0.16)}>
          <p className="text-[13px] text-[#dcdcf5]">{teams.label}</p>
          <ul className="mt-3.5 grid min-h-[130px] flex-1 auto-cols-fr grid-flow-col gap-[7px]">
            {teams.items.map((team, index) => (
              <li key={team.name} className="flex min-w-0 flex-col text-center">
                <div aria-hidden="true" className="relative min-h-0 flex-1">
                  <i
                    className="absolute inset-x-0 bottom-0 block rounded-lg transition-[clip-path] duration-700 ease-out motion-reduce:transition-none"
                    style={{
                      height: `${(team.spend / most) * 100}%`,
                      background: team.color ?? BARS[index % BARS.length],
                      clipPath: run ? "inset(0 round 7px)" : "inset(100% 0 0 round 7px)",
                      transitionDelay: `${0.35 + index * 0.1}s`,
                    }}
                  />
                </div>
                <span className="mt-1 truncate text-xs text-[#dcdcf5]">
                  {team.name}
                  <span className="sr-only"> {money(team.spend, { maximumFractionDigits: 0 })}</span>
                </span>
              </li>
            ))}
          </ul>
        </div>

        <div className={cn("neo-rise", TILE)} style={rise(0.24)}>
          <p className="text-[13px] text-[#dcdcf5]">{latest.label}</p>
          <ul className="mt-1 flex flex-1 flex-col">
            {latest.items.map((entry, index) => (
              <li key={`${entry.label}-${index}`} className="neo-rise flex flex-1 items-center justify-between gap-3 border-t border-white/11 py-2.5 text-sm" style={rise(0.45 + index * 0.1)}>
                <span className="min-w-0">{entry.label}</span>
                <b className="shrink-0 font-semibold">{money(entry.amount, { signDisplay: "exceptZero" })}</b>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}

export { BentoFinance };

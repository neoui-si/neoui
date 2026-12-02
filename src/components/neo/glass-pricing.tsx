"use client";

import * as React from "react";
import { IconCheck, IconMinus } from "@tabler/icons-react";

import { cn } from "@/lib/utils";
import { NumberTicker } from "./number-ticker";

/**
 * neo/ui: three plans of frosted glass on a dark gradient, with the recommended one in solid white.
 * The stage stays dark in either site theme and brings its own colours, so it takes no card look. With
 * transparency reduced the glass turns solid. Prices roll only the digits that change.
 */
export interface GlassPricingFeature {
  label: string;
  /** False shows it as not on this plan. Defaults to true. */
  included?: boolean;
}
export interface GlassPricingPlan {
  name: string;
  blurb: string;
  /** Price per month when billed monthly. 0 is shown as Free. */
  monthly: number;
  /** Price per month when billed yearly. */
  yearly: number;
  features: GlassPricingFeature[];
  cta: string;
  onSelect?: () => void;
  icon?: React.ReactNode;
  /** Marks the plan most people should pick. Drawn in solid white. */
  recommended?: boolean;
  /** Replaces the line under a free plan's price. */
  freeNote?: string;
}
export interface GlassPricingProof {
  /** Up to four sets of initials with a colour dark enough to hold white text. */
  people: { initials: string; color: string }[];
  label: string;
}
export interface GlassPricingProps extends Omit<React.ComponentProps<"section">, "children" | "title"> {
  title: string;
  /** The second line of the headline, set paler. */
  subtitle?: string;
  plans: GlassPricingPlan[];
  /** Shown on the recommended plan. */
  proof?: GlassPricingProof;
  badge?: string;
  currency?: string;
  defaultBilling?: "monthly" | "yearly";
  /** The warm light at the top. */
  glow?: string;
  /** The cool light at the lower left. */
  cool?: string;
  /** The stage itself, and the dark ink on the white plan. */
  ground?: string;
}

const RING = "outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-solid";
const DISPLAY = { fontFamily: '"Mona Sans Variable", var(--neo-font-sans, inherit)' } as const;

const PERIODS = ["monthly", "yearly"] as const;

function GlassPricing({
  title,
  subtitle,
  plans,
  proof,
  badge = "Most picked",
  currency = "GBP",
  defaultBilling = "yearly",
  glow = "#f08a4b",
  cool = "#1fa2a6",
  ground = "#0d1838",
  className,
  style,
  ...props
}: GlassPricingProps) {
  const [billing, setBilling] = React.useState(defaultBilling);
  const moveBilling = (event: React.KeyboardEvent<HTMLButtonElement>, index: number) => {
    const steps: Record<string, number> = { ArrowDown: index + 1, ArrowRight: index + 1, ArrowUp: index - 1, ArrowLeft: index - 1, Home: 0, End: PERIODS.length - 1 };
    const step = steps[event.key];
    if (step === undefined) return;
    event.preventDefault();
    const next = (step + PERIODS.length) % PERIODS.length;
    setBilling(PERIODS[next]!);
    event.currentTarget.parentElement?.querySelectorAll<HTMLElement>('[role="radio"]')[next]?.focus();
  };
  const paid = plans.filter((plan) => plan.monthly > 0);
  const saving = paid.length ? Math.round(Math.max(...paid.map((plan) => 1 - plan.yearly / plan.monthly)) * 100) : 0;
  const money = (value: number) => new Intl.NumberFormat("en-GB", { style: "currency", currency, maximumFractionDigits: 0 }).format(value);
  // Sized to the stage's width, not its height, so a phone's tall stack does not pull the lights under the text.
  const lights = `radial-gradient(44cqw 28cqw at 90% 0%, color-mix(in oklab, ${glow} 82%, transparent) 0%, transparent 100%), radial-gradient(40cqw 30cqw at 4% 100%, color-mix(in oklab, ${cool} 62%, transparent) 0%, transparent 100%), radial-gradient(56cqw 40cqw at 50% 56%, color-mix(in oklab, ${ground}, #6a6fe0 30%) 0%, transparent 100%)`;
  const stage = { background: ground, "--gp-ground": ground, ...style } as React.CSSProperties;
  return (
    <section
      data-slot="glass-pricing"
      className={cn("@container relative isolate w-full min-w-0 overflow-hidden rounded-4xl text-white", className)}
      style={stage}
      {...props}
    >
      <div className="px-5 pt-10 pb-6 @3xl:px-12 @3xl:pt-16 @3xl:pb-12">
      <div aria-hidden="true" className="absolute inset-0 -z-10" style={{ background: lights }} />
      <h3 className="text-center text-[30px] leading-[1.08] font-semibold tracking-[-0.035em] text-balance @3xl:text-[46px]" style={DISPLAY}>
        {title}
        {subtitle ? <span className="block text-white/80">{subtitle}</span> : null}
      </h3>
      <div className="mt-7 flex justify-center">
        <div role="radiogroup" aria-label="Billing period" className="relative grid grid-cols-2 rounded-(--radius-pill) bg-white/12 p-1 text-[13px] shadow-[inset_0_0_0_1px_rgb(255_255_255/0.18)] backdrop-blur-md">
          <span aria-hidden="true" className={cn("absolute inset-y-1 left-1 w-[calc(50%-4px)] rounded-(--radius-pill) bg-white transition-[translate] duration-200 ease-out motion-reduce:transition-none", billing === "yearly" && "translate-x-full")} />
          {PERIODS.map((period, index) => (
            <button
              key={period}
              type="button"
              role="radio"
              aria-checked={billing === period}
              tabIndex={billing === period ? 0 : -1}
              onClick={() => setBilling(period)}
              onKeyDown={(event) => moveBilling(event, index)}
              className={cn("relative rounded-(--radius-pill) px-4 py-1.5 font-medium whitespace-nowrap outline-white transition-colors motion-reduce:transition-none", RING, billing === period ? "text-[color:var(--gp-ground)]" : "text-white/85")}
            >
              {period === "monthly" ? "Monthly" : saving ? `Yearly, save ${saving}%` : "Yearly"}
            </button>
          ))}
        </div>
      </div>
      <div className="mt-8 grid items-stretch gap-3.5 @3xl:grid-cols-[1fr_1.06fr_1fr]">
        {plans.map((plan) => {
          const price = billing === "monthly" ? plan.monthly : plan.yearly;
          const lit = plan.recommended;
          return (
            <article
              key={plan.name}
              data-slot="glass-pricing-plan"
              data-recommended={lit || undefined}
              className={cn(
                "flex min-w-0 flex-col rounded-3xl p-6",
                lit
                  ? "bg-white text-[color:var(--gp-ground)] shadow-[0_30px_70px_-24px_rgb(0_0_0/0.7)] @3xl:-my-2.5"
                  : "bg-white/9 shadow-[inset_0_0_0_1px_rgb(255_255_255/0.18),inset_0_1px_0_rgb(255_255_255/0.25),0_24px_50px_-24px_rgb(0_0_0/0.6)] backdrop-blur-xl backdrop-saturate-150 [@media(prefers-reduced-transparency:reduce)]:bg-[color:color-mix(in_oklab,var(--gp-ground),white_14%)] [@media(prefers-reduced-transparency:reduce)]:backdrop-blur-none",
              )}
            >
              <div className="flex min-h-9 items-center justify-between gap-2">
                {plan.icon ? (
                  <span aria-hidden="true" className={cn("grid size-9 place-items-center rounded-2xl [&_svg]:size-[19px]", lit ? "bg-[color:var(--gp-ground)] text-white" : "bg-white/12 text-white")}>
                    {plan.icon}
                  </span>
                ) : null}
                {lit ? <span className="rounded-(--radius-pill) bg-[color:color-mix(in_oklab,var(--gp-ground)_8%,white)] px-2.5 py-0.5 text-[11.5px] font-semibold">{badge}</span> : null}
              </div>
              <h4 className="mt-3.5 text-[17px] font-semibold tracking-[-0.01em]" style={DISPLAY}>{plan.name}</h4>
              <p className={cn("mt-0.5 min-h-10 text-[13.5px] leading-5", lit ? "text-[color:color-mix(in_oklab,var(--gp-ground)_72%,white)]" : "text-white/80")}>{plan.blurb}</p>
              <p className="mt-4 flex items-baseline gap-1.5">
                <span className="text-[44px] leading-none font-semibold tracking-[-0.04em]" style={DISPLAY}>
                  {plan.monthly === 0 ? "Free" : <NumberTicker className="normal-nums" value={price} format="currency" currency={currency} formatOptions={{ maximumFractionDigits: 0 }} />}
                </span>
                {plan.monthly === 0 ? null : <span className={cn("text-[13.5px]", lit ? "text-[color:color-mix(in_oklab,var(--gp-ground)_72%,white)]" : "text-white/80")}>a month</span>}
              </p>
              <p className={cn("mt-1.5 text-[12.5px]", lit ? "text-[color:color-mix(in_oklab,var(--gp-ground)_72%,white)]" : "text-white/80")}>
                {plan.monthly === 0 ? (plan.freeNote ?? "Free for good") : billing === "yearly" ? `${money(plan.yearly * 12)} billed yearly` : "Billed monthly"}
              </p>
              <button
                type="button"
                onClick={plan.onSelect}
                className={cn(
                  "mt-4.5 min-h-11 cursor-pointer rounded-2xl px-3 text-sm font-medium transition-colors motion-reduce:transition-none",
                  RING,
                  lit
                    ? "bg-[color:var(--gp-ground)] text-white outline-[color:var(--gp-ground)] hover:bg-[color:color-mix(in_oklab,var(--gp-ground),white_14%)]"
                    : "bg-white/12 text-white shadow-[inset_0_0_0_1px_rgb(255_255_255/0.2)] outline-white hover:bg-white/20",
                )}
              >
                {plan.cta}
              </button>
              <ul className={cn("mt-5 grid gap-2.5 border-t pt-4 text-[13.5px]", lit ? "border-[color:color-mix(in_oklab,var(--gp-ground)_10%,white)]" : "border-white/15")}>
                {plan.features.map((feature) => {
                  const on = feature.included !== false;
                  return (
                    <li key={feature.label} className={cn("flex items-center gap-2.5", !on && (lit ? "text-[color:color-mix(in_oklab,var(--gp-ground)_66%,white)]" : "text-white/88"))}>
                      {on ? <IconCheck aria-hidden="true" size={15} stroke={2.4} className="shrink-0" style={{ color: lit ? "color-mix(in oklab, var(--gp-ground), #d4500f 70%)" : "color-mix(in oklab, white, #ffb27a 45%)" }} /> : <IconMinus aria-hidden="true" size={15} stroke={2} className="shrink-0 opacity-70" />}
                      <span className="min-w-0">
                        {on ? null : <span className="sr-only">Not on this plan: </span>}
                        {feature.label}
                      </span>
                    </li>
                  );
                })}
              </ul>
              {lit && proof ? (
                <div className="mt-4 flex items-center gap-2.5 text-[13px] text-[color:color-mix(in_oklab,var(--gp-ground)_72%,white)]">
                  <span aria-hidden="true" className="flex">
                    {proof.people.slice(0, 4).map((person, index) => (
                      <span key={person.initials} className={cn("grid size-7 place-items-center rounded-full text-[10px] font-semibold text-white shadow-[0_0_0_2px_white]", index > 0 && "-ml-1")} style={{ background: person.color }}>
                        {person.initials}
                      </span>
                    ))}
                  </span>
                  {proof.label}
                </div>
              ) : null}
            </article>
          );
        })}
      </div>
      </div>
    </section>
  );
}

export { GlassPricing };
